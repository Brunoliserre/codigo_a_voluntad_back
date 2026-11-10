import { AppError } from './AppError.js';

export class PostulacionNoPermitidaError extends AppError {
  constructor(message) {
    super(message, 409);
  }
}
