import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API Fiscal Open Source',
    version: '0.2.0',
    description: 'API open source para emissão e gestão de documentos fiscais brasileiros (NF-e 55).',
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Instância local' },
  ],
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
  },
  security: [{ ApiKeyAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica a saúde da API e a conexão com o SQLite',
        security: [],
        responses: {
          '200': { description: 'API e banco funcionando normalmente.' },
          '503': { description: 'Banco de dados desconectado.' },
        },
      },
    },
    '/api/v1/companies': {
      get: {
        tags: ['Empresas'],
        summary: 'Lista as empresas cadastradas',
        responses: {
          '200': { description: 'Lista de empresas retornada com sucesso.' },
          '401': { description: 'API Key ausente ou inválida.' },
        },
      },
      post: {
        tags: ['Empresas'],
        summary: 'Cadastra uma nova empresa',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cnpj', 'legalName', 'stateRegistration', 'uf'],
                properties: {
                  cnpj: { type: 'string', example: '12345678000199' },
                  legalName: { type: 'string', example: 'Empresa Exemplo LTDA' },
                  tradeName: { type: 'string', example: 'Empresa Exemplo' },
                  stateRegistration: { type: 'string', example: '123456789' },
                  uf: { type: 'string', example: 'SC' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Empresa cadastrada com sucesso.' },
          '400': { description: 'Dados inválidos.' },
          '401': { description: 'API Key ausente ou inválida.' },
        },
      },
    },
    '/api/v1/documents': {
      post: {
        tags: ['Documentos'],
        summary: 'Solicita a emissão de um documento fiscal (rota legada da Etapa 1)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['model', 'environment', 'companyId', 'payload'],
                properties: {
                  model: { type: 'string', enum: ['nfe', 'nfce', 'nfse'], example: 'nfe' },
                  environment: { type: 'string', enum: ['homologation', 'production'], example: 'homologation' },
                  companyId: { type: 'string', format: 'uuid' },
                  payload: { type: 'object', example: {} },
                },
              },
            },
          },
        },
        responses: {
          '401': { description: 'API Key ausente ou inválida.' },
          '501': { description: 'Motor legado reservado (use /api/v1/nfe/emit).' },
        },
      },
    },
    '/api/v1/nfe/status': {
      post: {
        tags: ['NF-e'],
        summary: 'Consulta o status do serviço da SEFAZ usando Certificado A1',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['certPath', 'certPassword'],
                properties: {
                  uf: { type: 'string', example: 'SC', default: 'SC' },
                  cUF: { type: 'string', example: '42', default: '42' },
                  environment: { type: 'string', enum: ['homologation', 'production'], default: 'homologation' },
                  certPath: { type: 'string', example: 'C:\\certificados\\empresa.pfx' },
                  certPassword: { type: 'string', example: 'senha_do_certificado' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Retorno da SEFAZ com cStat e xMotivo (107 = Serviço em Operação).' },
          '400': { description: 'Erro de validação ou falha ao ler o certificado A1.' },
          '401': { description: 'API Key ausente ou inválida.' },
        },
      },
    },
    '/api/v1/nfe/emit': {
      post: {
        tags: ['NF-e'],
        summary: 'Gera, assina e transmite uma NF-e (modelo 55) para a SEFAZ',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['certPath', 'certPassword', 'nfe'],
                properties: {
                  certPath: { type: 'string', example: 'C:\\certificados\\empresa.pfx' },
                  certPassword: { type: 'string', example: 'senha_do_certificado' },
                  uf: { type: 'string', example: 'SC' },
                  nfe: { type: 'object', example: {} },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Retorno da transmissão para a SEFAZ.' },
          '400': { description: 'Erro de validação, certificado ou montagem do XML.' },
          '401': { description: 'API Key ausente ou inválida.' },
        },
      },
    },
  },
};