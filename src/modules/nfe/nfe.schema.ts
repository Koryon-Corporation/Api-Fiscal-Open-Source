import { z } from 'zod';

const enderecoSchema = z.object({
  xLgr: z.string().min(2),
  nro: z.string().min(1),
  xCpl: z.string().optional(),
  xBairro: z.string().min(2),
  cMun: z.string().regex(/^\d{7}$/, 'cMun deve ter 7 dígitos (código IBGE).'),
  xMun: z.string().min(2),
  UF: z.string().length(2),
  CEP: z.string().regex(/^\d{8}$/, 'CEP deve ter 8 dígitos (apenas números).'),
  cPais: z.string().default('1058'),
  xPais: z.string().default('BRASIL'),
});

const itemSchema = z.object({
  cProd: z.string().min(1),
  xProd: z.string().min(1),
  NCM: z.string().regex(/^\d{8}$/, 'NCM deve ter 8 dígitos.'),
  CFOP: z.string().regex(/^\d{4}$/, 'CFOP deve ter 4 dígitos.'),
  uCom: z.string().min(1),
  qCom: z.number().positive(),
  vUnCom: z.number().positive(),
  vProd: z.number().positive(),
  CSOSN: z.string().default('102'),
});

export const nfeStatusSchema = z.object({
  uf: z.string().length(2).default('SC'),
  cUF: z.string().length(2).default('42'),
  environment: z.enum(['homologation', 'production']).default('homologation'),
  certPath: z.string().min(1),
  certPassword: z.string().min(1),
});

export const nfeConsultSchema = z.object({
  uf: z.string().length(2).default('SC'),
  environment: z.enum(['homologation', 'production']).default('homologation'),
  certPath: z.string().min(1),
  certPassword: z.string().min(1),
  chNFe: z.string().regex(/^\d{44}$/, 'chNFe deve ter exatamente 44 dígitos numéricos.'),
});

export const nfeEmitSchema = z.object({
  certPath: z.string().min(1),
  certPassword: z.string().min(1),
  uf: z.string().length(2).optional(),
  nfe: z.object({
    cUF: z.string().regex(/^\d{2}$/, 'cUF deve ter 2 dígitos.'),
    natOp: z.string().min(1),
    serie: z.string().min(1),
    nNF: z.string().min(1),
    tpAmb: z.enum(['1', '2']).default('2'),
    tpNF: z.enum(['0', '1']).default('1'),
    idDest: z.enum(['1', '2', '3']).default('1'),
    finNFe: z.enum(['1', '2', '3', '4']).default('1'),
    emit: z.object({
      CNPJ: z.string().regex(/^\d{14}$/, 'CNPJ do emitente deve ter 14 dígitos.'),
      xNome: z.string().min(2),
      xFant: z.string().optional(),
      IE: z.string().min(1),
      CRT: z.enum(['1', '2', '3']).default('1'),
      ender: enderecoSchema,
    }),
    dest: z.object({
      CNPJ: z.string().regex(/^\d{14}$/).optional(),
      CPF: z.string().regex(/^\d{11}$/).optional(),
      xNome: z.string().min(2),
      indIEDest: z.enum(['1', '2', '9']).default('9'),
      ender: enderecoSchema,
    }).refine((d) => Boolean(d.CNPJ || d.CPF), {
      message: 'Informe CNPJ ou CPF do destinatário.',
    }),
    itens: z.array(itemSchema).min(1, 'A NF-e deve ter pelo menos 1 item.'),
  }),
});