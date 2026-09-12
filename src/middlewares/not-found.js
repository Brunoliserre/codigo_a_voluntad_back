import { NotFoundError } from '../errors/NotFoundError.js';

export const notFoundHandler = (req, res, next) => {
  next(new NotFoundError(`No existe el recurso ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
};
