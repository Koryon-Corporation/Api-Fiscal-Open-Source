import https from 'node:https';
import type { ParsedCertificateA1 } from './certificate.service.js';

export type SefazEnvironment = '1' | '2'; // 1 = Produção | 2 = Homologação

/**
 * URLs oficiais de autorização da NF-e 4.00 (SVRS — atende SC e outros estados).
 * Outras UFs com autorizador próprio podem ser adicionadas neste mapa.
 */
const SEFAZ_AUTORIZACAO_URLS: Record<SefazEnvironment, Record<string, string>> = {
  // Homologação
  '2': {
    SC: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
    DEFAULT: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
  },
  // Produção
  '1': {
    SC: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
    DEFAULT: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
  },
};

const SEFAZ_STATUS_URLS: Record<SefazEnvironment, Record<string, string>> = {
  '2': {
    SC: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
    DEFAULT: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
  },
  '1': {
    SC: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
    DEFAULT: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
  },
};

const SEFAZ_CONSULTA_URLS: Record<SefazEnvironment, Record<string, string>> = {
  '2': {
    SC: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
    DEFAULT: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
  },
  '1': {
    SC: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
    DEFAULT: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
  },
};

export interface SendNfeResult {
  statusCode: number;
  url: string;
  rawResponseXml: string;
  cStat?: string;
  xMotivo?: string;
  nProt?: string;
}

export interface ConsultNfeInput {
  uf: string;
  tpAmb: SefazEnvironment;
  chNFe: string;
  certificate: ParsedCertificateA1;
}

function extractTagValue(xml: string, tag: string): string | undefined {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`));
  return match?.[1]?.trim();
}

/**
 * Monta o lote <enviNFe> e o envelope SOAP 1.2 exigidos pela SEFAZ (NFeAutorizacao4).
 */
export function buildSoapAutorizacaoEnvelope(
  signedNfeXml: string,
  idLote: string = Date.now().toString().slice(-15),
  indSinc: '0' | '1' = '1'
): string {
  const enviNFe = [
    `<enviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">`,
    `<idLote>${idLote}</idLote>`,
    `<indSinc>${indSinc}</indSinc>`,
    signedNfeXml,
    `</enviNFe>`,
  ].join('');

  return [
    `<?xml version="1.0" encoding="utf-8"?>`,
    `<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">`,
    `<soap12:Body>`,
    `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4">`,
    enviNFe,
    `</nfeDadosMsg>`,
    `</soap12:Body>`,
    `</soap12:Envelope>`,
  ].join('');
}

/**
 * Envia o XML assinado para o WebService NFeAutorizacao4 da SEFAZ via mTLS.
 */
export async function sendNfeToSefaz(params: {
  uf: string;
  tpAmb: SefazEnvironment;
  signedNfeXml: string;
  certificate: ParsedCertificateA1;
  idLote?: string;
  indSinc?: '0' | '1';
}): Promise<SendNfeResult> {
  const ufUpper = params.uf.toUpperCase();
  const envUrls = SEFAZ_AUTORIZACAO_URLS[params.tpAmb];
  const urlString = envUrls[ufUpper] ?? envUrls.DEFAULT;
  const url = new URL(urlString);

  const soapBody = buildSoapAutorizacaoEnvelope(
    params.signedNfeXml,
    params.idLote,
    params.indSinc ?? '1'
  );

  const payload = Buffer.from(soapBody, 'utf-8');

  const rawResponseXml = await new Promise<string>((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname,
        method: 'POST',
        cert: params.certificate.certPem,
        key: params.certificate.keyPem,
        headers: {
          'Content-Type': 'application/soap+xml; charset=utf-8',
          'Content-Length': payload.byteLength,
        },
        timeout: 30_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite esgotado ao aguardar resposta da SEFAZ.'));
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });

  return {
    statusCode: 200,
    url: urlString,
    rawResponseXml,
    cStat: extractTagValue(rawResponseXml, 'cStat'),
    xMotivo: extractTagValue(rawResponseXml, 'xMotivo'),
    nProt: extractTagValue(rawResponseXml, 'nProt'),
  };
}

/**
 * Consulta o status do serviço da SEFAZ (NFeStatusServico4) via mTLS.
 */
export async function checkSefazStatus(params: {
  uf: string;
  cUF: string;
  tpAmb: SefazEnvironment;
  certificate: ParsedCertificateA1;
}): Promise<SendNfeResult> {
  const ufUpper = params.uf.toUpperCase();
  const envUrls = SEFAZ_STATUS_URLS[params.tpAmb];
  const urlString = envUrls[ufUpper] ?? envUrls.DEFAULT;
  const url = new URL(urlString);

  const soapBody = [
    `<?xml version="1.0" encoding="utf-8"?>`,
    `<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">`,
    `<soap12:Body>`,
    `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4">`,
    `<consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">`,
    `<tpAmb>${params.tpAmb}</tpAmb>`,
    `<cUF>${params.cUF}</cUF>`,
    `<xServ>STATUS</xServ>`,
    `</consStatServ>`,
    `</nfeDadosMsg>`,
    `</soap12:Body>`,
    `</soap12:Envelope>`,
  ].join('');

  const payload = Buffer.from(soapBody, 'utf-8');

  const rawResponseXml = await new Promise<string>((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname,
        method: 'POST',
        cert: params.certificate.certPem,
        key: params.certificate.keyPem,
        headers: {
          'Content-Type': 'application/soap+xml; charset=utf-8',
          'Content-Length': payload.byteLength,
        },
        timeout: 20_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite esgotado ao consultar status da SEFAZ.'));
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });

  return {
    statusCode: 200,
    url: urlString,
    rawResponseXml,
    cStat: extractTagValue(rawResponseXml, 'cStat'),
    xMotivo: extractTagValue(rawResponseXml, 'xMotivo'),
  };
}

/**
 * Consulta a situação de uma NF-e pela chave de acesso (NFeConsultaProtocolo4) via mTLS.
 */
export async function consultNfeByKey(input: ConsultNfeInput) {
  const { uf, tpAmb, chNFe, certificate } = input;
  const ufUpper = uf.toUpperCase();
  const envUrls = SEFAZ_CONSULTA_URLS[tpAmb];
  const urlString = envUrls[ufUpper] ?? envUrls.DEFAULT;
  const url = new URL(urlString);

  const soapBody = [
    `<?xml version="1.0" encoding="utf-8"?>`,
    `<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">`,
    `<soap12:Body>`,
    `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeConsultaProtocolo4">`,
    `<consSitNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">`,
    `<tpAmb>${tpAmb}</tpAmb>`,
    `<xServ>CONSULTAR</xServ>`,
    `<chNFe>${chNFe}</chNFe>`,
    `</consSitNFe>`,
    `</nfeDadosMsg>`,
    `</soap12:Body>`,
    `</soap12:Envelope>`,
  ].join('');

  const payload = Buffer.from(soapBody, 'utf-8');

  const rawResponseXml = await new Promise<string>((resolve, reject) => {
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname,
        method: 'POST',
        cert: certificate.certPem,
        key: certificate.keyPem,
        headers: {
          'Content-Type':
            'application/soap+xml; charset=utf-8; action="http://www.portalfiscal.inf.br/nfe/wsdl/NFeConsultaProtocolo4/nfeConsultaNF"',
          'Content-Length': payload.byteLength,
        },
        timeout: 20_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite esgotado ao consultar protocolo da NF-e na SEFAZ.'));
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });

  return {
    uf: ufUpper,
    url: urlString,
    chNFe,
    cStat: extractTagValue(rawResponseXml, 'cStat'),
    xMotivo: extractTagValue(rawResponseXml, 'xMotivo'),
    nProt: extractTagValue(rawResponseXml, 'nProt'),
    rawResponseXml,
  };
}