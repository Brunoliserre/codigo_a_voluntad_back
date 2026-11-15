import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class ProyectoFinalizadoError extends AppError {
  constructor(
    proyectoId,
    message = 'El proyecto está finalizado y no acepta nuevas colaboraciones'
  ) {
    super(message, 409, Codigo.PROYECTO_FINALIZADO);
    this.proyectoId = proyectoId;
  }
}
