import { AppError } from './AppError.js';

export class CupoMenorQueAceptadasError extends AppError {
  constructor(perfilId, cupo, aceptadas) {
    super(
      `No se puede fijar el cupo del perfil ${perfilId} en ${cupo}: ya tiene ${aceptadas} colaboraciones aceptadas`,
      409
    );
  }
}
