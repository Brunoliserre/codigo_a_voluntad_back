import { AppError } from "./AppError.js";

export class DatosInvalidosError extends AppError {
  constructor(message = 'Datos ingresados inválidos') {
    super(message, 400);
  }
}
