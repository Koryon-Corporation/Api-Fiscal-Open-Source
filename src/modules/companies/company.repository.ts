import { randomUUID } from 'node:crypto';
import { db } from '../../database/database.js';
import type { CreateCompanyInput } from './company.schema.js';

export interface Company {
  id: string;
  legalName: string;
  tradeName: string | null;
  cnpj: string;
  stateRegistration: string | null;
  uf: string;
  taxRegime: string;
  createdAt: string;
}

type CompanyRow = {
  id: string; legal_name: string; trade_name: string | null; cnpj: string;
  state_registration: string | null; uf: string; tax_regime: string; created_at: string;
};

function map(row: CompanyRow): Company {
  return {
    id: row.id, legalName: row.legal_name, tradeName: row.trade_name,
    cnpj: row.cnpj, stateRegistration: row.state_registration, uf: row.uf,
    taxRegime: row.tax_regime, createdAt: row.created_at
  };
}

export const companyRepository = {
  list(): Company[] {
    const rows = db.prepare('SELECT * FROM companies ORDER BY created_at DESC').all() as CompanyRow[];
    return rows.map(map);
  },
  findById(id: string): Company | undefined {
    const row = db.prepare('SELECT * FROM companies WHERE id = ?').get(id) as CompanyRow | undefined;
    return row ? map(row) : undefined;
  },
  create(input: CreateCompanyInput): Company {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO companies
      (id, legal_name, trade_name, cnpj, state_registration, uf, tax_regime, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.legalName, input.tradeName ?? null, input.cnpj,
      input.stateRegistration ?? null, input.uf, input.taxRegime, createdAt);
    return this.findById(id)!;
  }
};
