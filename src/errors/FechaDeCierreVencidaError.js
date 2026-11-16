import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

// La búsqueda de un perfil quedaría abierta con una fecha de cierre que ya pasó: no recibiría postulaciones
export class FechaDeCierreVencidaError extends AppError {
  constructor(proyectoId, perfilId) {
    super(
      'La fecha de cierre de la búsqueda ya pasó: indicá una nueva o null para dejarla sin fecha',
      422,
      Codigo.FECHA_DE_CIERRE_VENCIDA
    );
    this.proyectoId = proyectoId;
    this.perfilId = perfilId;
  }
}
