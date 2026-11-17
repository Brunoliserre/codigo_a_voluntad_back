import { AppError } from './AppError.js';

export class HabilidadDuplicadaError extends AppError {
  // valor es el título normalizado, que choca con el código o con el título de otra habilidad
  constructor(valor) {
    super(`Ya existe una habilidad con ese título o código (${valor})`, 409);
    this.valor = valor;
  }
}
