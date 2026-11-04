export class Logro {
  constructor({ id = null, descripcion, porcentajeConcrecion, fecha = new Date() }) {
    this.id = id;
    this.descripcion = descripcion;
    this.porcentajeConcrecion = porcentajeConcrecion;
    this.fecha = fecha;
  }

  asignarId(id) {
    this.id = id;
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
