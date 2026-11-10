import { AppError } from './AppError.js';

export class PerfilConColaboracionesError extends AppError {
  constructor(perfilId) {
    super(
      `No se puede quitar el perfil con el id ${perfilId} porque tiene colaboraciones registradas`,
      409
    );
    this.perfilId = perfilId;
  }
}
