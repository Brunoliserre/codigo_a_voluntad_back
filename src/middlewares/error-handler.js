import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';
import { Codigo } from '../errors/codigos.js';

// Nombre del campo con error. Con strictObject, un campo desconocido llega con el path del objeto que lo contiene
// y su nombre en issue.keys (ej: path ['compromiso'] + keys ['extra'] => 'compromiso.extra')
const campoDe = (issue) => {
  if (issue.code !== 'unrecognized_keys') {
    return issue.path.join('.');
  }
  return issue.keys.map((clave) => [...issue.path, clave].join('.')).join(', ');
};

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
    const campo = campoDe(primero);
    return res.status(400).json({
      status: 'fail',
      codigo: Codigo.DATOS_INVALIDOS,
      // Si el error no es de un campo puntual (ej: no llegó body) no se nombra ningún campo
      message: campo ? `Error en el campo '${campo}': ${primero.message}` : primero.message,
      errores: err.issues.map((issue) => ({
        campo: campoDe(issue),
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
    // Algunos errores traen headers propios (ej: Allow en el 405)
    if (err.headers) {
      res.set(err.headers);
    }
    return res.status(err.statusCode).json({
      status: err.status,
      codigo: err.codigo,
      message: err.message,
      timestamp: err.timestamp,
    });
  }

  // Error HTTP de una librería (ej: express.json() con un JSON mal formado responde status 400)
  if (Number.isInteger(err.status) && err.status < 500) {
    return res.status(err.status).json({
      status: 'fail',
      // El JSON mal formado es el caso que el front puede distinguir; el resto va con uno genérico
      codigo: err.type === 'entity.parse.failed' ? Codigo.JSON_INVALIDO : Codigo.PEDIDO_INVALIDO,
      message: err.message,
      timestamp,
    });
  }

  // Cualquier otro error es un bug inesperado: se loggea y no se le revela nada al cliente
  console.error('ERROR INESPERADO:', err);
  return res.status(500).json({
    status: 'error',
    codigo: Codigo.ERROR_INTERNO,
    message: 'Ocurrió un error interno en el servidor',
    timestamp,
  });
};
