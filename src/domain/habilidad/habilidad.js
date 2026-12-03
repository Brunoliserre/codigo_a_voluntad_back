import { randomUUID } from 'node:crypto';

// El código de alta y el título normalizado salen de acá: minúsculas y los espacios como "_". Dos
// títulos que normalizan igual se consideran el mismo
export const normalizarTitulo = (titulo) => titulo.trim().toLowerCase().replace(/\s+/g, '_');

export class Habilidad {
  constructor({ id = randomUUID(), titulo, codigo, descripcion }) {
    this.id = id;
    this.titulo = titulo;
    this.codigo = codigo;
    this.descripcion = descripcion;
  }
}
