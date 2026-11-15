import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class HabilidadDuplicadaError extends AppError {
  constructor(codigoHabilidad) {
    super(
      `Ya existe una habilidad con el código ${codigoHabilidad}`,
      409,
      Codigo.HABILIDAD_DUPLICADA
    );
    // No se llama `codigo`: ese nombre es el del código de error que lleva toda AppError
    this.codigoHabilidad = codigoHabilidad;
  }
}
