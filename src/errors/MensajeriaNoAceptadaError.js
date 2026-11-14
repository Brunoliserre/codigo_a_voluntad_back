import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class MensajeriaNoAceptadaError extends AppError {
  constructor(colaboradoraId) {
    super(
      'La colaboradora no aceptó recibir mensajes internos',
      422,
      Codigo.MENSAJERIA_NO_ACEPTADA
    );
    this.colaboradoraId = colaboradoraId;
  }
}
