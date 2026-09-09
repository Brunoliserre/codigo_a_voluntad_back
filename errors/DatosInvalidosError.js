import { AppError } from "./AppError";

export class DatosInvalidosError extends AppError {
  constructor(message = 'Datos ingresados inválidos', code = 'DATOS_INVALIDOS') {
    super(message, code, 400);
  }
}

