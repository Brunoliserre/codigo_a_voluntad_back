export class Colectivo {
  constructor({ id = null, nombre, descripcion, ubicacion = null, tipoColectivo }) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.ubicacion = ubicacion;
    this.tipoColectivo = tipoColectivo;
  }

  asignarId(id) {
    this.id = id;
  }
}
