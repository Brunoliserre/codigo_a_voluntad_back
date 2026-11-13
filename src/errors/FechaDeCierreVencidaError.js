import { AppError } from './AppError.js';

// La convocatoria quedaría abierta con una fecha de cierre que ya pasó: no recibiría postulaciones
export class FechaDeCierreVencidaError extends AppError {
  constructor(proyectoId) {
    super(
      'La fecha de cierre de la convocatoria ya pasó: indicá una nueva o null para dejarla sin fecha',
      422
    );
    this.proyectoId = proyectoId;
  }
}
