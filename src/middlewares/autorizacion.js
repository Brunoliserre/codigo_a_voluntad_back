import { NoAutenticadoError } from '../errors/NoAutenticadoError.js';
import { SinPermisoError } from '../errors/SinPermisoError.js';
import { z } from 'zod';
import { idRequerido } from '../schemas/comunes.schema.js';
import * as proyectoService from '../services/proyecto.service.js';

/*
 * Contrato con la autenticación (Etapa 1 de la E3).
 *
 * Un middleware global de sesión, montado en app.js antes de /api, lee la cookie y:
 * - si la sesión es válida, deja en req.usuario:
 *     { id, rol: 'COLECTIVO' | 'COLABORADORA' | 'ADMIN', colectivoId?, colaboradoraId? }
 *   colectivoId viene si el rol es COLECTIVO y colaboradoraId si es COLABORADORA; el que no
 *   corresponde llega en null. Los roles son los de src/domain/usuario/rol.js.
 * - si no hay sesión válida, no toca req.usuario (ni lo pone en null) y sigue: NO responde 401.
 *   Los tests HTTP simulan la sesión definiendo req.usuario antes de la app (tests/helpers/sesion.js).
 *
 * Los middlewares de este archivo solo leen req.usuario, no saben cómo se guarda la sesión,
 * y son los que responden 401 (sin sesión) y 403 (sin permiso). Como en Express 5 un error
 * tirado en un middleware (o una promesa rechazada) llega solo al errorHandler, se usa throw.
 */

// Cada middleware verifica la sesión por su cuenta: si alguno se usa sin requiereSesion
// adelante, igual responde 401 en vez de fallar al leer un usuario inexistente
const usuarioDe = (req) => {
  if (!req.usuario) throw new NoAutenticadoError();
  return req.usuario;
};

// Cualquier usuario con sesión
export const requiereSesion = (req, res, next) => {
  usuarioDe(req);
  next();
};

// Fábrica: requiereRol(Rol.COLECTIVO) devuelve el middleware que exige ese rol (o alguno de varios)
export const requiereRol =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(usuarioDe(req).rol)) throw new SinPermisoError();
    next();
  };

// La colaboradora de la URL (/colaboradoras/:id/...) es la que tiene la sesión
export const esLaColaboradora = (req, res, next) => {
  if (usuarioDe(req).colaboradoraId !== req.params.id) throw new SinPermisoError();
  next();
};

// El colectivo de la URL (/colectivos/:id) es el que tiene la sesión. Como en esLaColaboradora,
// no se busca el colectivo: el de la sesión siempre existe, y cualquier otro id responde 403
export const esElColectivo = (req, res, next) => {
  if (usuarioDe(req).colectivoId !== req.params.id) throw new SinPermisoError();
  next();
};

// Todos los parámetros de las rutas de proyecto (:id, :perfilId, :logroId) son ids. Se validan
// todos acá para que un id mal formado dé 400 aunque el proyecto no exista
const paramsDeProyectoSchema = z.record(z.string(), idRequerido());

// El proyecto de la URL (/proyectos/:id/...) es del colectivo que tiene la sesión. El dueño es el
// colectivo y no el usuario, porque un colectivo puede tener varios usuarios. Primero se validan
// los ids (400) y que el proyecto exista (404), y recién después la autorización (403)
export const esDuenoDelProyecto = async (req, res, next) => {
  const usuario = usuarioDe(req);
  const { id } = paramsDeProyectoSchema.parse(req.params);
  const proyecto = await proyectoService.obtenerProyecto(id);
  if (proyecto.colectivoId !== usuario.colectivoId) throw new SinPermisoError();
  next();
};
