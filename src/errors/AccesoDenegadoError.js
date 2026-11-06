import { AppError } from './AppError.js';

// 403: hay sesión, pero ese usuario no puede hacer esta acción (ej: no es del colectivo dueño)
export class AccesoDenegadoError extends AppError {
  constructor(message = 'No tenés permiso para realizar esta acción') {
    super(message, 403);
  }
}
