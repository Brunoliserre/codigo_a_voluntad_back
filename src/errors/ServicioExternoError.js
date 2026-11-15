import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class ServicioExternoError extends AppError {
  constructor(message = 'Problemas con la conexión con el servicio externo') {
    super(message, 502, Codigo.SERVICIO_EXTERNO);
  }
}
