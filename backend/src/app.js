import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { openapi } from "./docs/openapi.js";
import { naoEncontrado, tratarErros } from "./middlewares/errorHandler.js";

export function criarApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("query parser", "simple");
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(morgan(":method :url :status :response-time ms"));
  app.use(cors({ origin: env.frontendUrls }));
  app.use(express.json({ limit: "100kb" }));

  app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(openapi, {
      customSiteTitle: "ArenaUni API",
      swaggerOptions: { persistAuthorization: true },
    }),
  );
  app.get("/openapi.json", (_req, res) => res.json(openapi));
  app.get("/", (_req, res) => res.redirect("/docs"));
  app.use("/api/v1", routes);

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}
