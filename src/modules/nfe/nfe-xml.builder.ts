export interface NfeAddress {
  xLgr: string;
  nro: string;
  xCpl?: string;
  xBairro: string;
  cMun: string;
  xMun: string;
  UF: string;
  CEP: string;
  fone?: string;
}

export interface NfeParty {
  CNPJ?: string;
  CPF?: string;
  xNome: string;
  IE?: string;
  indIEDest?: '1' | '2' | '9'; // 1=Contribuinte, 2=Isento, 9=Não contribuinte
  ender: NfeAddress;
}

export interface NfeItemInput {
  cProd: string;
  xProd: string;
  NCM: string;
  CFOP: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  /** CSOSN para Simples Nacional (ex: '102', '400', '500') */
  csosn?: string;
  /** Origem da mercadoria (0 = Nacional) */
  orig?: string;
}

export interface BuildNfeXmlInput {
  /** '1' = Produção | '2' = Homologação */
  tpAmb: '1' | '2';
  /** Código IBGE da UF (ex: '42' para SC) */
  cUF: string;
  /** Código numérico aleatório de 8 dígitos */
  cNF: string;
  natOp: string;
  serie: number;
  nNF: number;
  dhEmi: string; // Ex: '2026-12-24T14:15:00-03:00'
  emit: NfeParty & { CNPJ: string; IE: string; CRT: '1' | '2' | '3' };
  dest: NfeParty;
  items: NfeItemInput[];
}

export interface BuildNfeXmlResult {
  xml: string;
  chNFe: string;
  infNfeId: string;
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatMoney(value: number): string {
  return value.toFixed(2);
}

function formatQty(value: number): string {
  return value.toFixed(4);
}

/**
 * Calcula o Dígito Verificador (cDV) da chave de acesso (Módulo 11).
 */
function calculateMod11(base43: string): string {
  let sum = 0;
  let weight = 2;

  for (let i = base43.length - 1; i >= 0; i--) {
    sum += Number(base43[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }

  const remainder = sum % 11;
  const dv = remainder === 0 || remainder === 1 ? 0 : 11 - remainder;
  return String(dv);
}

/**
 * Monta a chave de acesso de 44 dígitos da NF-e (modelo 55).
 */
export function generateAccessKey(params: {
  cUF: string;
  dhEmi: string;
  cnpjEmit: string;
  serie: number;
  nNF: number;
  tpEmis?: string;
  cNF: string;
}): { chNFe: string; cDV: string } {
  const date = params.dhEmi; // YYYY-MM-DD...
  const aamm = `${date.slice(2, 4)}${date.slice(5, 7)}`;
  const cnpj = onlyDigits(params.cnpjEmit).padStart(14, '0');
  const mod = '55';
  const serie = String(params.serie).padStart(3, '0');
  const nNF = String(params.nNF).padStart(9, '0');
  const tpEmis = params.tpEmis ?? '1';
  const cNF = onlyDigits(params.cNF).padStart(8, '0').slice(-8);

  const base43 = `${params.cUF.padStart(2, '0')}${aamm}${cnpj}${mod}${serie}${nNF}${tpEmis}${cNF}`;
  const cDV = calculateMod11(base43);

  return { chNFe: `${base43}${cDV}`, cDV };
}

export function buildNfeXml(input: BuildNfeXmlInput): BuildNfeXmlResult {
  const { chNFe, cDV } = generateAccessKey({
    cUF: input.cUF,
    dhEmi: input.dhEmi,
    cnpjEmit: input.emit.CNPJ,
    serie: input.serie,
    nNF: input.nNF,
    cNF: input.cNF,
  });

  const infNfeId = `NFe${chNFe}`;
  const isHomologation = input.tpAmb === '2';

  let totalProd = 0;

  const detXml = input.items
    .map((item, idx) => {
      const nItem = idx + 1;
      const vProd = item.qCom * item.vUnCom;
      totalProd += vProd;

      const orig = item.orig ?? '0';
      const csosn = item.csosn ?? '102';

      return [
        `<det nItem="${nItem}">`,
        `<prod>`,
        `<cProd>${escapeXml(item.cProd)}</cProd>`,
        `<cEAN>SEM GTIN</cEAN>`,
        `<xProd>${escapeXml(isHomologation && nItem === 1 ? 'NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL' : item.xProd)}</xProd>`,
        `<NCM>${onlyDigits(item.NCM)}</NCM>`,
        `<CFOP>${onlyDigits(item.CFOP)}</CFOP>`,
        `<uCom>${escapeXml(item.uCom)}</uCom>`,
        `<qCom>${formatQty(item.qCom)}</qCom>`,
        `<vUnCom>${formatQty(item.vUnCom)}</vUnCom>`,
        `<vProd>${formatMoney(vProd)}</vProd>`,
        `<cEANTrib>SEM GTIN</cEANTrib>`,
        `<uTrib>${escapeXml(item.uCom)}</uTrib>`,
        `<qTrib>${formatQty(item.qCom)}</qTrib>`,
        `<vUnTrib>${formatQty(item.vUnCom)}</vUnTrib>`,
        `<indTot>1</indTot>`,
        `</prod>`,
        `<imposto>`,
        `<ICMS>`,
        `<ICMSSN${csosn === '102' || csosn === '103' || csosn === '300' || csosn === '400' ? '102' : '500'}>`,
        `<orig>${orig}</orig>`,
        `<CSOSN>${csosn}</CSOSN>`,
        `</ICMSSN${csosn === '102' || csosn === '103' || csosn === '300' || csosn === '400' ? '102' : '500'}>`,
        `</ICMS>`,
        `<PIS><PISOutr><CST>99</CST><vBC>0.00</vBC><pPIS>0.00</pPIS><vPIS>0.00</vPIS></PISOutr></PIS>`,
        `<COFINS><COFINSOutr><CST>99</CST><vBC>0.00</vBC><pCOFINS>0.00</pCOFINS><vCOFINS>0.00</vCOFINS></COFINSOutr></COFINS>`,
        `</imposto>`,
        `</det>`,
      ].join('');
    })
    .join('');

  const destDoc = input.dest.CNPJ
    ? `<CNPJ>${onlyDigits(input.dest.CNPJ)}</CNPJ>`
    : `<CPF>${onlyDigits(input.dest.CPF ?? '')}</CPF>`;

  const destName = isHomologation
    ? 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
    : input.dest.xNome;

  const xml = [
    `<NFe xmlns="http://www.portalfiscal.inf.br/nfe">`,
    `<infNFe Id="${infNfeId}" versao="4.00">`,
    `<ide>`,
    `<cUF>${input.cUF}</cUF>`,
    `<cNF>${onlyDigits(input.cNF).padStart(8, '0').slice(-8)}</cNF>`,
    `<natOp>${escapeXml(input.natOp)}</natOp>`,
    `<mod>55</mod>`,
    `<serie>${input.serie}</serie>`,
    `<nNF>${input.nNF}</nNF>`,
    `<dhEmi>${input.dhEmi}</dhEmi>`,
    `<tpNF>1</tpNF>`,
    `<idDest>1</idDest>`,
    `<cMunFG>${onlyDigits(input.emit.ender.cMun)}</cMunFG>`,
    `<tpImp>1</tpImp>`,
    `<tpEmis>1</tpEmis>`,
    `<cDV>${cDV}</cDV>`,
    `<tpAmb>${input.tpAmb}</tpAmb>`,
    `<finNFe>1</finNFe>`,
    `<indFinal>1</indFinal>`,
    `<indPres>1</indPres>`,
    `<procEmi>0</procEmi>`,
    `<verProc>api-fiscal-os-0.1.0</verProc>`,
    `</ide>`,
    `<emit>`,
    `<CNPJ>${onlyDigits(input.emit.CNPJ)}</CNPJ>`,
    `<xNome>${escapeXml(input.emit.xNome)}</xNome>`,
    `<enderEmit>`,
    `<xLgr>${escapeXml(input.emit.ender.xLgr)}</xLgr>`,
    `<nro>${escapeXml(input.emit.ender.nro)}</nro>`,
    input.emit.ender.xCpl ? `<xCpl>${escapeXml(input.emit.ender.xCpl)}</xCpl>` : '',
    `<xBairro>${escapeXml(input.emit.ender.xBairro)}</xBairro>`,
    `<cMun>${onlyDigits(input.emit.ender.cMun)}</cMun>`,
    `<xMun>${escapeXml(input.emit.ender.xMun)}</xMun>`,
    `<UF>${input.emit.ender.UF}</UF>`,
    `<CEP>${onlyDigits(input.emit.ender.CEP)}</CEP>`,
    `<cPais>1058</cPais>`,
    `<xPais>BRASIL</xPais>`,
    input.emit.ender.fone ? `<fone>${onlyDigits(input.emit.ender.fone)}</fone>` : '',
    `</enderEmit>`,
    `<IE>${onlyDigits(input.emit.IE)}</IE>`,
    `<CRT>${input.emit.CRT}</CRT>`,
    `</emit>`,
    `<dest>`,
    destDoc,
    `<xNome>${escapeXml(destName)}</xNome>`,
    `<enderDest>`,
    `<xLgr>${escapeXml(input.dest.ender.xLgr)}</xLgr>`,
    `<nro>${escapeXml(input.dest.ender.nro)}</nro>`,
    input.dest.ender.xCpl ? `<xCpl>${escapeXml(input.dest.ender.xCpl)}</xCpl>` : '',
    `<xBairro>${escapeXml(input.dest.ender.xBairro)}</xBairro>`,
    `<cMun>${onlyDigits(input.dest.ender.cMun)}</cMun>`,
    `<xMun>${escapeXml(input.dest.ender.xMun)}</xMun>`,
    `<UF>${input.dest.ender.UF}</UF>`,
    `<CEP>${onlyDigits(input.dest.ender.CEP)}</CEP>`,
    `<cPais>1058</cPais>`,
    `<xPais>BRASIL</xPais>`,
    `</enderDest>`,
    `<indIEDest>${input.dest.indIEDest ?? '9'}</indIEDest>`,
    `</dest>`,
    detXml,
    `<total>`,
    `<ICMSTot>`,
    `<vBC>0.00</vBC><vICMS>0.00</vICMS><vICMSDeson>0.00</vICMSDeson>`,
    `<vFCP>0.00</vFCP><vBCST>0.00</vBCST><vST>0.00</vST>`,
    `<vFCPST>0.00</vFCPST><vFCPSTRet>0.00</vFCPSTRet>`,
    `<vProd>${formatMoney(totalProd)}</vProd>`,
    `<vFrete>0.00</vFrete><vSeg>0.00</vSeg><vDesc>0.00</vDesc>`,
    `<vII>0.00</vII><vIPI>0.00</vIPI><vIPIDevol>0.00</vIPIDevol>`,
    `<vPIS>0.00</vPIS><vCOFINS>0.00</vCOFINS><vOutro>0.00</vOutro>`,
    `<vNF>${formatMoney(totalProd)}</vNF>`,
    `</ICMSTot>`,
    `</total>`,
    `<transp><modFrete>9</modFrete></transp>`,
    `<pag><detPag><tPag>01</tPag><vPag>${formatMoney(totalProd)}</vPag></detPag></pag>`,
    `</infNFe>`,
    `</NFe>`,
  ].join('');

  return { xml, chNFe, infNfeId };
}