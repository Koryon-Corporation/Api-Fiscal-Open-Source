import { Router } from 'express';
import { ZodError } from 'zod';
import { createCompanySchema } from './company.schema.js';
import { companyRepository } from './company.repository.js';

export const companyRoutes = Router();

companyRoutes.get('/', (_req, res) => {
  res.json({ success: true, data: companyRepository.list() });
});

companyRoutes.get('/:id', (req, res) => {
  const company = companyRepository.findById(req.params.id);
  if (!company) {
    return res.status(404).json({
      success: false, error: { code: 'COMPANY_NOT_FOUND', message: 'Empresa não encontrada.' }
    });
  }
  res.json({ success: true, data: company });
});

companyRoutes.post('/', (req, res) => {
  const parsed = createCompanySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: parsed.error.flatten() }
    });
  }

  try {
    const company = companyRepository.create(parsed.data);
    return res.status(201).json({ success: true, data: company });
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false, error: { code: 'CNPJ_ALREADY_EXISTS', message: 'Já existe uma empresa cadastrada com este CNPJ.' }
      });
    }
    throw error;
  }
});
