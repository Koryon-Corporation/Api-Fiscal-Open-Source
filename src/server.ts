import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.PORT, env.HOST, () => {
  console.log(`API Fiscal disponível em http://localhost:${env.PORT}`);
  console.log(`Swagger: http://localhost:${env.PORT}/api-docs`);
});
