import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class CupoCompletoError extends AppError {
  constructor(perfilId) {
    super(`El perfil ${perfilId} ya completó su cupo de colaboradoras`, 409, Codigo.CUPO_COMPLETO);
  }
}
