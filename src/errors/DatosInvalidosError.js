import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class DatosInvalidosError extends AppError {
  constructor(message = 'Datos ingresados inválidos') {
    super(message, 400, Codigo.DATOS_INVALIDOS);
  }
}
