# Arquitetura

## Princípios

1. Cada documento fiscal possui módulo próprio.
2. Regras de negócio não devem ficar acopladas às rotas HTTP.
3. Provedores fiscais devem implementar contratos internos comuns, sem presumir que todos os municípios/UFs usam os mesmos serviços.
4. Certificados e credenciais nunca devem aparecer em logs.
5. A API não deve declarar uma nota como autorizada até receber e validar a resposta oficial do autorizador.

## Próxima estrutura planejada para NF-e

- `modules/nfe/domain`: entidades e regras de domínio.
- `modules/nfe/application`: casos de uso (emitir, consultar, cancelar, inutilizar).
- `modules/nfe/infra`: XML, assinatura, SOAP e adaptadores SEFAZ.
- `providers/sefaz`: endpoints e particularidades por autorizador/UF.
- `shared/certificates`: carregamento seguro do A1.
- `shared/xml`: serialização e validação dos leiautes oficiais.

## Observação sobre modelos

O campo `model` seleciona o documento, mas não torna os leiautes intercambiáveis. NF-e, NFC-e, NFS-e, CT-e e MDF-e possuem esquemas, regras e integrações diferentes.
