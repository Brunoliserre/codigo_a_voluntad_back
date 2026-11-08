import { AppError } from './AppError.js';

export class CredencialesInvalidasError extends AppError {
  constructor() {
    super('Email o contraseña incorrectos', 401);
  }
}
