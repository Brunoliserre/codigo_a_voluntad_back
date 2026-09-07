class Habilidad {
  constructor({ id = null, titulo, codigo, descripcion }) {
    this.id = id;
    this.titulo = titulo;
    this.codigo = codigo;
    this.descripcion = descripcion;
  }
}

export default Habilidad;