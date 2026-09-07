class Colectivo {
  constructor({
    id = null,
    nombre,
    descripcion,
    ubicacion,
    tipo_colectivo,
    proyectos = [],
  }) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.ubicacion = ubicacion;
    this.tipo_colectivo = tipo_colectivo;
    this.proyectos = proyectos;
  }

  cargarProyecto(proyecto) {
    this.proyectos.push(proyecto);
  }
}

export default Colectivo;