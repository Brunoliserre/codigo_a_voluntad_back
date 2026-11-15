import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class HabilidadIncompatibleError extends AppError {
  constructor(habilidadesRequeridas = []) {
    const codigos = habilidadesRequeridas.map((h) => h.codigo).join(', ');
    super(
      `La colaboradora no cuenta con ninguna de las habilidades requeridas por el proyecto${codigos ? `: ${codigos}` : ''}`,
      422,
      Codigo.HABILIDAD_INCOMPATIBLE
    );
    this.habilidadesRequeridas = habilidadesRequeridas.map((h) => h.codigo);
  }
}
