import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class CredencialesInvalidasError extends AppError {
  constructor() {
    super('Email o contraseña incorrectos', 401, Codigo.CREDENCIALES_INVALIDAS);
  }
}
