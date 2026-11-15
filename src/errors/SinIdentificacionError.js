import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

// En el alta lo valida el schema; en el PATCH depende de lo guardado, así que se valida el resultado
export class SinIdentificacionError extends AppError {
  constructor(colaboradoraId) {
    super(
      'La colaboradora tiene que tener un nickname o un nombre y apellido',
      422,
      Codigo.SIN_IDENTIFICACION
    );
    this.colaboradoraId = colaboradoraId;
  }
}
