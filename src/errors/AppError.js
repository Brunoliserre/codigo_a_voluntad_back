export class AppError extends Error {
  // El código es obligatorio: sin él, un error nuevo saldría sin identificador estable
  constructor(message, statusCode, codigo) {
    super(message);
    if (!codigo) throw new TypeError(`${new.target.name} necesita un código de error`);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.status = statusCode >= 500 ? 'error' : 'fail';
    this.timestamp = new Date().toISOString();
  }
}
