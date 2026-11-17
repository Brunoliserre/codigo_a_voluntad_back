import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class ConsentimientoInconsistenteError extends AppError {
  constructor(colaboradoraId) {
    super(
      'Para aceptar notificaciones externas hay que aceptar mensajes internos',
      422,
      Codigo.CONSENTIMIENTO_INCONSISTENTE
    );
    this.colaboradoraId = colaboradoraId;
  }
}
