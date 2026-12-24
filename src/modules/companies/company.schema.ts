import { z } from 'zod';

export const createCompanySchema = z.object({
  legalName: z.string().trim().min(2).max(160),
  tradeName: z.string().trim().max(160).optional(),
  cnpj: z.string().regex(/^\d{14}$/, 'Informe o CNPJ com 14 dígitos, somente números.'),
  stateRegistration: z.string().trim().max(30).optional(),
  uf: z.string().regex(/^[A-Z]{2}$/, 'UF deve conter duas letras maiúsculas.'),
  taxRegime: z.enum(['simples_nacional', 'lucro_presumido', 'lucro_real', 'mei'])
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
