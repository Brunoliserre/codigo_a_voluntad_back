import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class MetodoNoPermitidoError extends AppError {
  constructor(metodo, permitidos) {
    super(
      `El método ${metodo} no está permitido en esta ruta. Permitidos: ${permitidos}`,
      405,
      Codigo.METODO_NO_PERMITIDO
    );
    // El estándar exige informar los métodos válidos en el header Allow
    this.headers = { Allow: permitidos };
  }
}
