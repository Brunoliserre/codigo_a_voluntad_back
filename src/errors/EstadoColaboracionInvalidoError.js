import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class EstadoColaboracionInvalidoError extends AppError {
  constructor(accion, estado) {
    super(
      `No se puede ${accion} una colaboración en estado ${estado}`,
      409,
      Codigo.ESTADO_COLABORACION_INVALIDO
    );
    this.estado = estado;
  }
}
