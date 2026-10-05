import { NotFoundError } from '../errors/NotFoundError.js';
// En vez de responder directamente ete middleware crea un mensaje con la URL perdida hacia el next(err)
export const notFoundHandler = (req, res, next) => {
  next(new NotFoundError(`No existe el recurso ${req.originalUrl}`));
};
