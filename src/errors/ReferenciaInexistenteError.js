import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

// La URL existe pero el body referencia algo que no existe: no es un 404 (el recurso pedido está),
// es un contenido que no se puede procesar
export class ReferenciaInexistenteError extends AppError {
  constructor(message = 'El pedido referencia un recurso que no existe') {
    super(message, 422, Codigo.REFERENCIA_INEXISTENTE);
  }
}
