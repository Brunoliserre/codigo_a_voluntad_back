import { AppError } from './AppError.js';

export class MedioPreferidoNoRegistradoError extends AppError {
  constructor(colaboradoraId, tipoMedio) {
    super(`La colaboradora no tiene registrado un medio de contacto de tipo ${tipoMedio}`, 422);
    this.colaboradoraId = colaboradoraId;
    this.tipoMedio = tipoMedio;
  }
}
