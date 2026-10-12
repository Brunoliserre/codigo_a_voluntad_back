import { AppError } from './AppError.js';

export class SinMediosDeContactoError extends AppError {
  constructor(colaboradoraId) {
    super(
      'La colaboradora aceptó notificaciones externas pero no tiene medios de contacto registrados',
      422
    );
    this.colaboradoraId = colaboradoraId;
  }
}
