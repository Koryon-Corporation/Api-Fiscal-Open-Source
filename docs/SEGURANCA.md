# Segurança mínima

- Gere uma API Key exclusiva por instalação e não reutilize exemplos.
- Não exponha a API diretamente à internet sem HTTPS, firewall e controle de acesso.
- Restrinja permissões da pasta `data`.
- Não versione `.env`, certificados A1 (`.pfx`/`.p12`) ou backups.
- A etapa de certificados deverá implementar criptografia em repouso e proteção da senha.
- Faça backups criptografados e teste a restauração.
- Rotacione a chave quando houver suspeita de vazamento.
