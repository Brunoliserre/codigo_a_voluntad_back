import { AppError } from './AppError.js';

export class EstadoColaboracionInvalidoError extends AppError {
  constructor(accion, estado) {
    super(`No se puede ${accion} una colaboración en estado ${estado}`, 409);
    this.estado = estado;
  }
}
