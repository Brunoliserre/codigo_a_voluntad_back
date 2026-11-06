import * as tokenService from '../services/token.service.js';
import { NOMBRE_COOKIE } from '../config/auth.js';
import { NoAutenticadoError } from '../errors/NoAutenticadoError.js';
import { AccesoDenegadoError } from '../errors/AccesoDenegadoError.js';

// Siempre en este orden: primero autenticar, después autorizar.
//   autenticar        -> "¿quién sos?"    -> si falla, 401
//   autorizar(roles)  -> "¿qué podés?"    -> si falla, 403
// Tres niveles de ruta: pública (sin nada), logueado (autenticar), con rol (autenticar + autorizar).

export const autenticar = (req, res, next) => {
  const token = req.cookies?.[NOMBRE_COOKIE];
  if (!token) return next(new NoAutenticadoError('No autenticado'));

  try {
    // Después de autenticar, req.usuario tiene id, rol y el perfil que representa
    req.usuario = tokenService.verificar(token);
  } catch {
    return next(new NoAutenticadoError('Token inválido o vencido'));
  }
  next();
};

export const autorizar =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.usuario?.rol) ? next() : next(new AccesoDenegadoError('No tenés permisos'));
