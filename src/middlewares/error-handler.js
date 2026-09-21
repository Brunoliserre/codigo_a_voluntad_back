import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';

// Express reconoce el middleware de errores por tener 4 parámetros (err, req, res, next)
export const errorHandler = (err, req, res, next) => {
  // Si la respuesta ya empezó a enviarse no se puede responder de nuevo, se delega al handler por defecto de Express
  if (res.headersSent) {
    return next(err);
  }

  const timestamp = new Date().toISOString();

  // Error de validación (Zod): message con el primer error y errores[] con todos
  if (err instanceof ZodError) {
    const [primero] = err.issues;
    return res.status(400).json({
      status: 'fail',
      message: `Error en el campo '${primero.path.join('.')}': ${primero.message}`,
      errores: err.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensaje: issue.message,
      })),
      timestamp,
    });
  }

  // Error de negocio propio (NotFoundError, ProyectoFinalizadoError, etc.)
  if (err instanceof AppError) {
    // Solo loggea errores que importan (5xx), los 4xx son de reglas de negocio, no importa loggearlos
    if (err.statusCode >= 500) {
      console.error(err);
    }
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
      timestamp: err.timestamp,
    });
  }

  // Error HTTP de una librería (ej: express.json() con un JSON mal formado responde status 400)
  if (Number.isInteger(err.status) && err.status < 500) {
    return res.status(err.status).json({
      status: 'fail',
      message: err.message,
      timestamp,
    });
  }

  // Cualquier otro error es un bug inesperado: se loggea y no se le revela nada al cliente
  console.error('ERROR INESPERADO:', err);
  return res.status(500).json({
    status: 'error',
    message: 'Ocurrió un error interno en el servidor',
    timestamp,
  });
};
