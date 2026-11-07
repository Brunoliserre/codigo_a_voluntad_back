import { randomUUID } from 'node:crypto';

export class Habilidad {
  constructor({ id = randomUUID(), titulo, codigo, descripcion }) {
    this.id = id;
    this.titulo = titulo;
    this.codigo = codigo;
    this.descripcion = descripcion;
  }
}
