import { Router } from 'express';
import { z } from 'zod';

export const documentRoutes = Router();

const documentRequestSchema = z.object({
  model: z.enum(['nfe', 'nfce', 'nfse', 'cte', 'cte_os', 'mdfe']),
  environment: z.enum(['homologation', 'production']),
  companyId: z.string().uuid(),
  payload: z.record(z.unknown())
});

/**
 * @openapi
 * /api/v1/documents:
 *   post:
 *     summary: Solicita a emissão de um documento fiscal
 *     description: Endpoint reservado para a etapa de implementação fiscal. Esta versão valida o formato básico e não transmite documentos.
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [model, environment, companyId, payload]
 *             properties:
 *               model:
 *                 type: string
 *                 enum: [nfe, nfce, nfse, cte, cte_os, mdfe]
 *               environment:
 *                 type: string
 *                 enum: [homologation, production]
 *               companyId:
 *                 type: string
 *                 format: uuid
 *               payload:
 *                 type: object
 *     responses:
 *       501:
 *         description: Emissão ainda não implementada nesta versão.
 */
documentRoutes.post('/', (req, res) => {
  const parsed = documentRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: parsed.error.flatten() }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      code: 'FISCAL_PROVIDER_NOT_IMPLEMENTED',
      message: 'O motor de emissão fiscal será implementado nas próximas etapas. Nenhum documento foi transmitido.'
    },
    requested: {
      model: parsed.data.model,
      environment: parsed.data.environment,
      companyId: parsed.data.companyId
    }
  });
});
