import { AppError } from './AppError.js';

export class NotFoundError extends AppError {
  constructor(message = 'Recurso no encontrado', code = 'NOT_FOUND') {
    super(message, code, 404);
  }
}