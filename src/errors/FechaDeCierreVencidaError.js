import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

// La convocatoria quedaría abierta con una fecha de cierre que ya pasó: no recibiría postulaciones
export class FechaDeCierreVencidaError extends AppError {
  constructor(proyectoId) {
    super(
      'La fecha de cierre de la convocatoria ya pasó: indicá una nueva o null para dejarla sin fecha',
      422,
      Codigo.FECHA_DE_CIERRE_VENCIDA
    );
    this.proyectoId = proyectoId;
  }
}
