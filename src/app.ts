import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { db } from './database/database.js';
import { requireApiKey } from './middleware/api-key.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { companyRoutes } from './modules/companies/company.routes.js';
import { documentRoutes } from './modules/documents/document.routes.js';
import { swaggerSpec } from './docs/swagger.js';
import { nfeRoutes } from './modules/nfe/nfe.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origem não permitida pelo CORS.'));
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(pinoHttp({ level: env.LOG_LEVEL }));

app.get('/', (_req, res) => {
  res.json({ name: 'API Fiscal Open Source', version: '0.1.0', docs: '/api-docs' });
});

app.get('/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ success: true, status: 'healthy', database: 'connected' });
  } catch {
    res.status(503).json({ success: false, status: 'unhealthy', database: 'disconnected' });
  }
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Todas as rotas abaixo exigem X-API-Key válida
app.use('/api/v1', requireApiKey);
app.use('/api/v1/nfe', nfeRoutes);
app.use('/api/v1/companies', companyRoutes);
app.use('/api/v1/documents', documentRoutes);

app.use(notFound);
app.use(errorHandler);