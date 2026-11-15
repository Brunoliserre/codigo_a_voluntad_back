import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class NotFoundError extends AppError {
  constructor(message = 'Recurso no encontrado') {
    super(message, 404, Codigo.NO_ENCONTRADO);
  }
}
