import { AppError } from './AppError.js';

// Una sola clase con tres motivos distintos: el cliente los distingue por el código
// (POSTULACION_EN_CURSO, POSTULACION_RECHAZADA o POSTULACION_DADA_DE_BAJA), no por el mensaje.
export class PostulacionNoPermitidaError extends AppError {
  constructor(message, codigo) {
    super(message, 409, codigo);
  }
}
