import { AppError } from './AppError.js';

export class SnapshotNoDisponibleError extends AppError {
  constructor(message = 'El snapshot de Geo no está cargado') {
    super(message, 500);
  }
}
