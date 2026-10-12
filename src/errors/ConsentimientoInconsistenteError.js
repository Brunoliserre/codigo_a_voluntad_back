import { AppError } from './AppError.js';

export class ConsentimientoInconsistenteError extends AppError {
  constructor(colaboradoraId) {
    super('Para aceptar notificaciones externas hay que aceptar mensajes internos', 422);
    this.colaboradoraId = colaboradoraId;
  }
}
