import express from "express";
import swaggerUi from "swagger-ui-express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import routes from "./routes/index.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { errorHandler } from "./middlewares/error-handler.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const spec = parse(readFileSync(join(__dirname, "../docs/openapi.yaml"), "utf-8"));

const app = express();

app.use(express.json());
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
app.use(routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
