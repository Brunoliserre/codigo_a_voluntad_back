import { randomUUID } from 'node:crypto';

export class Logro {
  constructor({ id = randomUUID(), descripcion, porcentajeConcrecion, fecha = new Date() }) {
    this.id = id;
    this.descripcion = descripcion;
    this.porcentajeConcrecion = porcentajeConcrecion;
    this.fecha = fecha;
  }

  cambiarDescripcion(descripcion) {
    this.descripcion = descripcion;
  }

  cambiarPorcentajeConcrecion(porcentajeConcrecion) {
    this.porcentajeConcrecion = porcentajeConcrecion;
  }

  cambiarFecha(fecha) {
    this.fecha = fecha;
  }
}
