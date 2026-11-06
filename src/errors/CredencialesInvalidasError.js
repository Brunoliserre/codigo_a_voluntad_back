import { AppError } from './AppError.js';

// Mismo mensaje si el email no existe o si la contraseña es incorrecta: así no se puede averiguar
// qué emails están registrados probando el login
export class CredencialesInvalidasError extends AppError {
  constructor() {
    super('Email o contraseña incorrectos', 401);
  }
}
