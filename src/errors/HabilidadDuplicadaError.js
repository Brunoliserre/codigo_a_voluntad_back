import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class HabilidadDuplicadaError extends AppError {
  // codigoHabilidad es el título normalizado, que choca con el código o con el título de otra
  // habilidad (en un alta es también el código que se le daría)
  constructor(codigoHabilidad) {
    super(
      `Ya existe una habilidad con ese título o código (${codigoHabilidad})`,
      409,
      Codigo.HABILIDAD_DUPLICADA
    );
    // No se llama `codigo`: ese nombre es el del código de error que lleva toda AppError
    this.codigoHabilidad = codigoHabilidad;
  }
}
