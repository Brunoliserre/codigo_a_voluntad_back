import { AppError } from './AppError.js';

export class CupoCompletoError extends AppError {
  constructor(perfilId) {
    super(`El perfil ${perfilId} ya completó su cupo de colaboradoras`, 409);
  }
}
