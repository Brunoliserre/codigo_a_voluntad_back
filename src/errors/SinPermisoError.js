import { AppError } from './AppError.js';

// 403: hay sesión, pero el usuario no puede hacer esta acción sobre este recurso
export class SinPermisoError extends AppError {
  constructor(message = 'No tenés permiso para realizar esta acción') {
    super(message, 403);
  }
}
