import { AppError } from './AppError.js';

// 401: no hay sesión (o venció). El cliente tiene que loguearse
export class NoAutenticadoError extends AppError {
  constructor(message = 'Tenés que iniciar sesión') {
    super(message, 401);
  }
}
