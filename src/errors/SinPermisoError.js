import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class SinPermisoError extends AppError {
  constructor(message = 'No tenés permiso para realizar esta acción') {
    super(message, 403, Codigo.SIN_PERMISO);
  }
}
