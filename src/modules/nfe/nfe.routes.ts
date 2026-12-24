import { Router, type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { loadCertificateA1FromFile } from './certificate.service.js';
import { buildNfeXml } from './nfe-xml.builder.js';
import { signNfeXml } from './xml-signer.service.js';
import {
  checkSefazStatus,
  consultNfeByKey,
  sendNfeToSefaz,
} from './sefaz-client.service.js';
import {
  nfeConsultSchema,
  nfeEmitSchema,
  nfeStatusSchema,
} from './nfe.schema.js';

export const nfeRoutes = Router();

function handleNfeError(error: unknown, res: Response, next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos na requisição.',
        details: error.flatten(),
      },
    });
  }

  if (error instanceof Error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'NFE_ERROR',
        message: error.message,
      },
    });
  }

  return next(error);
}

nfeRoutes.post('/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = nfeStatusSchema.parse(req.body);
    const cert = loadCertificateA1FromFile(data.certPath, data.certPassword);
    const tpAmb = data.environment === 'production' ? '1' : '2';

    const result = await checkSefazStatus({
      uf: data.uf,
      cUF: data.cUF,
      tpAmb,
      certificate: cert,
    });

    return res.json({
      success: true,
      certificate: {
        commonName: cert.commonName,
        validTo: cert.validTo,
        isExpired: cert.isExpired,
      },
      sefaz: {
        cStat: result.cStat,
        xMotivo: result.xMotivo,
        url: result.url,
      },
    });
  } catch (error) {
    return handleNfeError(error, res, next);
  }
});

nfeRoutes.post('/consult', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = nfeConsultSchema.parse(req.body);
    const cert = loadCertificateA1FromFile(data.certPath, data.certPassword);
    const tpAmb = data.environment === 'production' ? '1' : '2';

    const result = await consultNfeByKey({
      uf: data.uf,
      tpAmb,
      chNFe: data.chNFe,
      certificate: cert,
    });

    return res.json({
      success: true,
      sefaz: {
        chNFe: result.chNFe,
        cStat: result.cStat,
        xMotivo: result.xMotivo,
        nProt: result.nProt,
        url: result.url,
      },
      rawResponseXml: result.rawResponseXml,
    });
  } catch (error) {
    return handleNfeError(error, res, next);
  }
});

nfeRoutes.post('/emit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { certPath, certPassword, uf, nfe } = nfeEmitSchema.parse(req.body);
    const cert = loadCertificateA1FromFile(certPath, certPassword);

    const { xml, chNFe, infNfeId } = buildNfeXml(nfe);
    const signedXml = signNfeXml(xml, infNfeId, cert);

    const result = await sendNfeToSefaz({
      uf: uf ?? nfe.emit.ender.UF,
      tpAmb: nfe.tpAmb,
      signedNfeXml: signedXml,
      certificate: cert,
    });

    return res.json({
      success: true,
      chNFe,
      cStat: result.cStat,
      xMotivo: result.xMotivo,
      nProt: result.nProt,
      rawResponseXml: result.rawResponseXml,
    });
  } catch (error) {
    return handleNfeError(error, res, next);
  }
});