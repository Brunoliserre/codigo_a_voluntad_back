export class Colectivo {
  constructor({ id = null, nombre, descripcion, ubicacion = null, tipoColectivo, proyectos = [] }) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.ubicacion = ubicacion;
    this.tipoColectivo = tipoColectivo;
    this.proyectos = proyectos;
  }

  asignarId(id) {
    this.id = id;
  }

  cargarProyecto(proyecto) {
    this.proyectos.push(proyecto);
  }
}
