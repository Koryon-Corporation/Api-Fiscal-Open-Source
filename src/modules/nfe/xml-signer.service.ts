import { SignedXml } from 'xml-crypto';
import type { ParsedCertificateA1 } from './certificate.service.js';

/**
 * Assina a tag <infNFe> de um XML de NF-e (modelo 55) usando certificado A1.
 */
export function signNfeXml(
  xml: string,
  infNfeId: string,
  certificate: ParsedCertificateA1
): string {
  if (certificate.isExpired) {
    throw new Error('O certificado digital A1 está vencido.');
  }

  // Remove cabeçalho/rodapé e quebras de linha do certificado para colocar em <X509Certificate>
  const cleanCert = certificate.certPem
    .replace(/-----BEGIN CERTIFICATE-----/g, '')
    .replace(/-----END CERTIFICATE-----/g, '')
    .replace(/\r?\n/g, '');

  const sig = new SignedXml({
    privateKey: certificate.keyPem,
    publicCert: certificate.certPem,
    signatureAlgorithm: 'http://www.w3.org/2000/09/xmldsig#rsa-sha1',
    canonicalizationAlgorithm: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
    getKeyInfoContent: () =>
      `<X509Data><X509Certificate>${cleanCert}</X509Certificate></X509Data>`,
  });

  sig.addReference({
    xpath: `//*[@Id='${infNfeId}']`,
    transforms: [
      'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
      'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
    ],
    digestAlgorithm: 'http://www.w3.org/2000/09/xmldsig#sha1',
  });

  sig.computeSignature(xml, {
    location: {
      reference: `//*[local-name(.)='infNFe']`,
      action: 'after',
    },
  });

  return sig.getSignedXml();
}