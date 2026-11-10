import { AppError } from './AppError.js';

export class BusquedaCerradaError extends AppError {
  constructor(proyectoId, message = 'El proyecto no está recibiendo postulaciones') {
    super(message, 409);
    this.proyectoId = proyectoId;
  }
}
