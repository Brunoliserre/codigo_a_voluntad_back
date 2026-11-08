import * as tokenService from '../services/token.service.js';
import { NOMBRE_COOKIE } from '../config/auth.js';

// Autenticación ("¿quién sos?"), según el contrato de src/middlewares/autorizacion.js.
// Va global en app.js, antes de /api: lee el JWT de la cookie httpOnly y, si la firma es válida y no
// venció, deja en req.usuario { id, rol, colectivoId, colaboradoraId }.
// Si no hay token, o es inválido o venció, no toca req.usuario y sigue: NO responde 401 acá, porque
// hay rutas públicas. El 401 y el 403 los responden los middlewares de autorizacion.js en cada ruta
// protegida (requiereSesion, requiereRol, esLaColaboradora, esDuenoDelProyecto), siempre en ese orden:
// primero autenticar, después autorizar.
export const cargarUsuario = (req, res, next) => {
  const token = req.cookies?.[NOMBRE_COOKIE];
  if (token) {
    try {
      req.usuario = tokenService.verificar(token);
    } catch {
      // Token inválido o vencido: es como no tener sesión
    }
  }
  next();
};
