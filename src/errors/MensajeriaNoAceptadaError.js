import { AppError } from './AppError.js';

export class MensajeriaNoAceptadaError extends AppError {
  constructor(colaboradoraId) {
    super('La colaboradora no aceptó recibir mensajes internos', 422);
    this.colaboradoraId = colaboradoraId;
  }
}
