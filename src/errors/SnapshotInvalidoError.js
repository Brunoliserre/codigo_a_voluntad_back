import { AppError } from './AppError.js';

export class SnapshotInvalidoError extends AppError {
  constructor(message = 'El árbol de Geo no produjo ninguna localidad.') {
    super(message, 500);
  }
}
