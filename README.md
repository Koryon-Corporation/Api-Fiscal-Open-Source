# API Fiscal Open Source

API REST open source e auto-hospedável para integrar sistemas a documentos fiscais eletrônicos brasileiros.

> **Estado atual: etapa 2 (NF-e 55 em homologação).** A estrutura da API, autenticação por chave, banco SQLite, cadastro básico de empresas, documentação Swagger e Docker estão preparados, e as rotas de NF-e 4.00 (`/status`, `/emit`, `/consult` e `/cancel`) com validação Zod, certificado A1 e comunicação SOAP/mTLS com a SEFAZ (SVRS) já estão implementadas para testes em homologação.

## Objetivos

- Código aberto e gratuito, para cada pessoa instalar e hospedar sua própria instância.
- API REST documentada com Swagger.
- Módulos independentes para NF-e, NFC-e, NFS-e, CT-e, CT-e OS e MDF-e.
- Integração somente por meios documentados/oficiais dos órgãos e provedores fiscais.
- Sem serviço central obrigatório e sem cobrança por emissão.

## Requisitos

- Node.js 20 ou superior (recomendado Node.js 22 LTS).
- npm.
- Docker e Docker Compose (opcionais).

## Instalação local

```bash
git clone https://github.com/SEU-USUARIO/api-fiscal-open-source.git
cd api-fiscal-open-source
npm install
```

Copie `.env.example` para `.env` e altere `API_KEY` para uma chave longa e aleatória.

Linux/macOS:
```bash
cp .env.example .env
```

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Inicie em desenvolvimento:
```bash
npm run dev
```

A API ficará em `http://localhost:3000` e a documentação em `http://localhost:3000/api-docs`.

## Instalação com Docker

```bash
cp .env.example .env
```

Edite `.env` e defina uma `API_KEY` forte. Depois:

```bash
docker compose up -d --build
```

Os dados SQLite ficam persistidos na pasta `./data`.

## Autenticação

As rotas `/api/v1/*` exigem o cabeçalho:

```http
X-API-Key: sua-chave-configurada-no-arquivo-env
```

Não publique seu `.env`, certificado digital, senha de certificado ou chave de produção no GitHub.

## Endpoints disponíveis nesta etapa

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/v1/nfe/status` | Consulta status do serviço da SEFAZ (`NFeStatusServico4`) |
| POST | `/api/v1/nfe/emit` | Gera, assina e transmite uma NF-e 55 (`NFeAutorizacao4`) |
| POST | `/api/v1/nfe/consult` | Consulta a situação de uma NF-e pela chave (`NFeConsultaProtocolo4`) |
| POST | `/api/v1/nfe/cancel` | Envia evento de cancelamento `110111` (`NFeRecepcaoEvento4`) |

### Cadastrar empresa

```bash
curl -X POST http://localhost:3000/api/v1/companies \
  -H "Content-Type: application/json" \
  -H "X-API-Key: sua-chave" \
  -d '{
    "legalName": "Empresa Exemplo LTDA",
    "tradeName": "Empresa Exemplo",
    "cnpj": "00000000000100",
    "stateRegistration": "ISENTO",
    "uf": "SC",
    "taxRegime": "simples_nacional"
  }'
```

O CNPJ acima é ilustrativo. Use dados válidos da empresa no seu ambiente.

## Documentos planejados

- NF-e (55)
- NFC-e (65)
- NFS-e (padrão nacional e integrações municipais aplicáveis)
- CT-e (57)
- CT-e OS (67)
- MDF-e (58)

A disponibilidade de cada documento depende de legislação, credenciamento, UF/município, certificado, ambiente e serviços oficiais aplicáveis.

## Roadmap

### Etapa 1 — Fundação (esta versão)
- [x] Estrutura TypeScript + Express
- [x] Configuração por variáveis de ambiente
- [x] SQLite com persistência
- [x] Autenticação por API Key
- [x] Cadastro básico de empresas
- [x] Swagger
- [x] Docker
- [x] Health check
- [ ] Testes automatizados abrangentes e CI

### Etapa 2 — NF-e (55)
- [x] Modelo fiscal e validações Zod (`/status`, `/emit`, `/consult`, `/cancel`)
- [x] Certificado A1 e assinatura XML
- [x] Comunicação com serviços oficiais da SEFAZ (SVRS)
- [x] Autorização, consulta e cancelamento (`110111`)
- [ ] Inutilização e CC-e (`110110`)
- [ ] XML autorizado (`nfeProc`) e DANFE
- [ ] Testes em homologação com certificado A1 real

### Etapas seguintes
NFC-e, NFS-e, CT-e, CT-e OS e MDF-e, cada um com seus requisitos técnicos e integrações.

## Segurança — importante

Esta é uma base inicial, não um emissor fiscal pronto para produção. Antes de uso real, serão necessários revisão de segurança, gestão segura de certificados e segredos, controle de acesso por empresa, trilhas de auditoria, testes fiscais e validação com documentação oficial vigente.

Não armazene certificados A1 em texto puro. A implementação futura deverá prever criptografia em repouso, permissões restritas, proteção de backups e nunca registrar senhas ou conteúdo sensível em logs.

## Contribuição

Pull requests são bem-vindos. Antes de implementar uma integração fiscal, consulte os manuais técnicos e documentação oficial vigente do documento e do órgão autorizador.

## Aviso legal

Este projeto é independente e comunitário. Não é afiliado, endossado ou mantido pelo Sebrae, Receita Federal, ENCAT ou SEFAZ. O software não substitui orientação contábil ou fiscal.
