import { AppError } from './AppError.js';

// 401: el pedido no trae una sesión válida. El front lo usa para mandar al login
export class NoAutenticadoError extends AppError {
  constructor(message = 'Tenés que iniciar sesión para acceder a este recurso') {
    super(message, 401);
  }
}
