import express from 'express';
import app from '../../src/app.js';

// Simula el middleware de sesión de la autenticación: toma req.usuario del header X-Usuario-Test
// (un JSON con la forma del contrato de src/middlewares/autorizacion.js). Una app de Express es
// también un middleware, así que la app real se monta dentro de esta. El código de producción
// nunca lee este header: existe solo en los tests
export const appConSesion = () => {
  const envoltorio = express();
  envoltorio.use((req, res, next) => {
    const usuario = req.get('X-Usuario-Test');
    if (usuario) req.usuario = JSON.parse(usuario);
    next();
  });
  envoltorio.use(app);
  return envoltorio;
};

export const comoUsuario = (usuario) => ({ 'X-Usuario-Test': JSON.stringify(usuario) });
