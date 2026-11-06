import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './docs/swagger.js';
import routes from './routes/index.js';
import { notFoundHandler } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import { cargarUsuario } from './middlewares/auth.js';

// Carpeta con el bundle del front (vite build). Si no existe, el backend corre solo como API
const carpetaFront = resolve(process.env.FRONT_DIST ?? 'public');
const hayFront = existsSync(join(carpetaFront, 'index.html'));

const app = express();

// CORS solo si se define CORS_ORIGIN: en desarrollo el front (Vite) corre en otro puerto.
// En producción no se define, porque Express sirve el front y la API desde el mismo origen.
// preflightContinue deja que metodoNoPermitido conteste el OPTIONS con su header Allow.
if (process.env.CORS_ORIGIN) {
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN.split(','),
      credentials: true,
      preflightContinue: true,
    })
  );
}
app.use(express.json());
// Llena req.cookies, y cargarUsuario deja en req.usuario el usuario del JWT (si hay uno válido)
app.use(cookieParser());
app.use(cargarUsuario);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api', routes);
// Una ruta de API que no existe responde 404 en JSON, nunca el HTML del front
app.use('/api', notFoundHandler);

if (hayFront) {
  app.use(express.static(carpetaFront));
  // Cualquier otro GET es una página del SPA: React Router la resuelve en el navegador
  app.get('/{*ruta}', (req, res) => res.sendFile(join(carpetaFront, 'index.html')));
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
