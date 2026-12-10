import { criarApp } from "./app.js";
import { conectarBanco } from "./config/db.js";
import { env, exigirConfiguracao } from "./config/env.js";

try {
  exigirConfiguracao();
  await conectarBanco();
  console.log("MongoDB conectado.");
  criarApp().listen(env.port, () => {
    console.log(`ArenaUni API em http://localhost:${env.port}/api/v1`);
    console.log(`Swagger em     http://localhost:${env.port}/docs`);
  });
} catch (e) {
  console.error("Falha ao iniciar:", e.message);
  process.exit(1);
}
