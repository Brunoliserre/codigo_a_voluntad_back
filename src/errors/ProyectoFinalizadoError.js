import { AppError } from './AppError.js';

export class ProyectoFinalizadoError extends AppError {
  constructor(
    proyectoId,
    message = 'El proyecto está finalizado y no acepta nuevas colaboraciones'
  ) {
    super(message, 409);
    this.proyectoId = proyectoId;
  }
}
