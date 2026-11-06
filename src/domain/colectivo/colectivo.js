import { randomUUID } from 'node:crypto';

export class Colectivo {
  constructor({ id = randomUUID(), nombre, descripcion, ubicacion = null, tipoColectivo }) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.ubicacion = ubicacion;
    this.tipoColectivo = tipoColectivo;
  }
}
