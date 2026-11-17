import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class PerfilConColaboracionesError extends AppError {
  constructor(perfilId) {
    super(
      `No se puede quitar el perfil con el id ${perfilId} porque tiene colaboraciones registradas`,
      409,
      Codigo.PERFIL_CON_COLABORACIONES
    );
    this.perfilId = perfilId;
  }
}
