import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class SnapshotNoDisponibleError extends AppError {
  constructor(message = 'El snapshot de Geo no está cargado') {
    super(message, 503, Codigo.SNAPSHOT_NO_DISPONIBLE);
  }
}
