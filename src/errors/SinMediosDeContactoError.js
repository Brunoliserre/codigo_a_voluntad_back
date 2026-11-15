import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class SinMediosDeContactoError extends AppError {
  constructor(colaboradoraId) {
    super(
      'La colaboradora aceptó notificaciones externas pero no tiene medios de contacto registrados',
      422,
      Codigo.SIN_MEDIOS_DE_CONTACTO
    );
    this.colaboradoraId = colaboradoraId;
  }
}
