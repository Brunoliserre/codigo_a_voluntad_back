// eslint-disable-next-line no-unused-vars -- Express reconoce el middleware de errores por su aridad de 4 parámetros
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode ?? err.status ?? 500;
// Solo loggea errores que importan (5xx), los 4xx son de reglas de negocio, no importa loggearlos
  if (statusCode >= 500) {
    console.error(err);
  }
// Construye el Json
  res.status(statusCode).json({
    error: {
      code: err.code ?? 'INTERNAL_ERROR',
      message: err.message ?? 'Ocurrió un error inesperado',
      date: err.date ?? new Date().toISOString(),
    },
  });
};
