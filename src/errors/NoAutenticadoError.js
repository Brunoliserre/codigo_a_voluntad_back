import { AppError } from './AppError.js';

export class NoAutenticadoError extends AppError {
  constructor(message = 'Tenés que iniciar sesión para acceder a este recurso') {
    super(message, 401);
  }
}
