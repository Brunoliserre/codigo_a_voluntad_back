import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './docs/swagger.js';
import routes from './routes/index.js';
import { notFoundHandler } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import cookieParser from 'cookie-parser';

const app = express();

app.use(express.json());
// Llena req.cookies: de ahí autenticar lee el token
app.use(cookieParser());
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use(routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
