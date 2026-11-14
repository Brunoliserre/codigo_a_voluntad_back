import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class CupoMenorQueAceptadasError extends AppError {
  constructor(perfilId, cupo, aceptadas) {
    super(
      `No se puede fijar el cupo del perfil ${perfilId} en ${cupo}: ya tiene ${aceptadas} colaboraciones aceptadas`,
      409,
      Codigo.CUPO_MENOR_QUE_ACEPTADAS
    );
  }
}
