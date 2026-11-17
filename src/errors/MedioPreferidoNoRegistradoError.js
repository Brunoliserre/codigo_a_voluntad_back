import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class MedioPreferidoNoRegistradoError extends AppError {
  constructor(colaboradoraId, tipoMedio) {
    super(
      `La colaboradora no tiene registrado un medio de contacto de tipo ${tipoMedio}`,
      422,
      Codigo.MEDIO_PREFERIDO_NO_REGISTRADO
    );
    this.colaboradoraId = colaboradoraId;
    this.tipoMedio = tipoMedio;
  }
}
