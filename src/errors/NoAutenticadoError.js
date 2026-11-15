import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class NoAutenticadoError extends AppError {
  constructor(message = 'Tenés que iniciar sesión para acceder a este recurso') {
    super(message, 401, Codigo.NO_AUTENTICADO);
  }
}
