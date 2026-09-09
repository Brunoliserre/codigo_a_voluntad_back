import { TipoColectivo } from "./enums";
import { DatosInvalidosError } from "../errors/DatosInvalidosError.js"

class Colectivo {
  constructor({ id = null, nombre, descripcion, ubicacion = null, tipoColectivo, proyectos = [] }) {
    if (!Object.values(TipoColectivo).includes(tipoColectivo)) {
      throw new DatosInvalidosError(`Tipo de colectivo iválido: ${tipoColectivo}. Valores permitidos ${Object.values(TipoColectivo).join(', ')}`)
    }
    
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.ubicacion = ubicacion;
    this.tipoColectivo = tipoColectivo;
    this.proyectos = proyectos;
  }
  

  cargarProyecto(proyecto) {
    this.proyectos.push(proyecto);
  }
}

export default Colectivo;
