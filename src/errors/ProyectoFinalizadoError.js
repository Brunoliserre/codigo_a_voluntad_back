import { AppError } from './AppError.js';

export class ProyectoFinalizadoError extends AppError {
  constructor(
    proyectoId,
    message = 'El proyecto está finalizado y no acepta nuevas colaboraciones'
  ) {
    super(message, 'PROYECTO_FINALIZADO', 409);
    this.proyectoId = proyectoId;
  }
}
