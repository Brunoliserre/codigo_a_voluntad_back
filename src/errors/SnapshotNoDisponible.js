export class SnapshotNoDisponibleError extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = 'SnapshotNoDisponibleError';
    this.status = 500;
  }
}
