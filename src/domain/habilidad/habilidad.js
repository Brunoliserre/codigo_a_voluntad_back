export class Habilidad {
  constructor({ id = null, titulo, codigo, descripcion }) {
    this.id = id;
    this.titulo = titulo;
    this.codigo = codigo;
    this.descripcion = descripcion;
  }

  asignarId(id) {
    this.id = id;
  }
}
