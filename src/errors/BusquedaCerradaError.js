import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class BusquedaCerradaError extends AppError {
  constructor(proyectoId, message = 'El proyecto no está recibiendo postulaciones') {
    super(message, 409, Codigo.BUSQUEDA_CERRADA);
    this.proyectoId = proyectoId;
  }
}
