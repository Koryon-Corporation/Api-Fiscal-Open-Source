import fs from 'node:fs';
import forge from 'node-forge';

export interface ParsedCertificateA1 {
  certPem: string;
  keyPem: string;
  commonName: string;
  validFrom: Date;
  validTo: Date;
  isExpired: boolean;
  serialNumber: string;
}

export function loadCertificateA1FromBuffer(
  pfxBuffer: Buffer,
  password: string
): ParsedCertificateA1 {
  const p12Der = forge.util.createBuffer(pfxBuffer.toString('binary'));
  const p12Asn1 = forge.asn1.fromDer(p12Der);

  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);
  } catch {
    throw new Error('Falha ao abrir o certificado A1. Verifique se a senha está correta.');
  }

  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag });
  const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });

  const certBag = certBags[forge.pki.oids.certBag]?.[0];
  const keyBag = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];

  if (!certBag?.cert || !keyBag?.key) {
    throw new Error('Arquivo .pfx inválido: certificado ou chave privada não encontrados.');
  }

  const cert = certBag.cert;
  const now = new Date();
  const validFrom = cert.validity.notBefore;
  const validTo = cert.validity.notAfter;
  const commonNameAttr = cert.subject.getField('CN');
  const commonName = typeof commonNameAttr?.value === 'string' ? commonNameAttr.value : '';

  return {
    certPem: forge.pki.certificateToPem(cert),
    keyPem: forge.pki.privateKeyToPem(keyBag.key),
    commonName,
    validFrom,
    validTo,
    isExpired: now < validFrom || now > validTo,
    serialNumber: cert.serialNumber,
  };
}

export function loadCertificateA1FromFile(
  filePath: string,
  password: string
): ParsedCertificateA1 {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Arquivo de certificado não encontrado: ${filePath}`);
  }

  const pfxBuffer = fs.readFileSync(filePath);
  return loadCertificateA1FromBuffer(pfxBuffer, password);
}