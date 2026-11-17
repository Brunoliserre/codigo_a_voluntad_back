import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class ColaboracionModificadaError extends AppError {
  constructor() {
    super(
      'Las colaboraciones cambiaron mientras se procesaba el pedido: revisá su estado y volvé a intentar',
      409,
      Codigo.COLABORACION_MODIFICADA
    );
  }
}
