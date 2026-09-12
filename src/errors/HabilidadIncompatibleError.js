import { AppError } from './AppError.js';

export class HabilidadIncompatibleError extends AppError {
  constructor(habilidadesRequeridas = []) {
    const codigos = habilidadesRequeridas.map((h) => h.codigo).join(', ');
    super(
      `La colaboradora no cuenta con ninguna de las habilidades requeridas por el proyecto${codigos ? `: ${codigos}` : ''}`,
      'HABILIDAD_INCOMPATIBLE',
      422
    );
    this.habilidadesRequeridas = habilidadesRequeridas.map((h) => h.codigo);
  }
}