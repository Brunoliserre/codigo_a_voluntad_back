import { AppError } from './AppError.js';

export class ProyectoFinalizadoError extends AppError {
  constructor(proyectoId = null) {
    super(
      'El proyecto está finalizado y no acepta nuevas colaboraciones',
      'PROYECTO_FINALIZADO',
      409
    );
    this.proyectoId = proyectoId;
  }
}