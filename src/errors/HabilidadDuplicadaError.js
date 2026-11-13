import { AppError } from './AppError.js';

export class HabilidadDuplicadaError extends AppError {
  constructor(codigo) {
    super(`Ya existe una habilidad con el código ${codigo}`, 409);
    this.codigo = codigo;
  }
}
