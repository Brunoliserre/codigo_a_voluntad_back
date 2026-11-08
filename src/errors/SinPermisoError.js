import { AppError } from './AppError.js';

export class SinPermisoError extends AppError {
  constructor(message = 'No tenés permiso para realizar esta acción') {
    super(message, 403);
  }
}
