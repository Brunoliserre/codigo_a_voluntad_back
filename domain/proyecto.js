import { Estado } from './enums.js';

export class Proyecto {
   constructor({ id = null, titulo, descripcion, compromiso, modalidades, habilidades = [], colectivoId = null}) {
    this.id = id;
    this.titulo = titulo;
    this.descripcion = descripcion;
    this.compromiso = compromiso;
    this.modalidad = modalidad;
    this.estado = Estado.ACTIVO;
    this.habilidades = habilidades;
    this.colaboraciones = [];
    this.colectivoId = colectivoId;
  }

  finalizarProyecto() {
    this.estado = Estado.FINALIZADO;
  }

  estaFinalizado() {
    return this.estado === Estado.FINALIZADO;
  }

  aceptarColaborador(colaboradora) {
    if (this.estaFinalizado()) throw new ProyectoFinalizadoError();
    if (!colaboradora.esCompatibleCon(this)) throw new HabilidadIncompatibleError();

    const colaboracion = Colaboracion.crear(this, colaboradora);
    this.colaboraciones.push(colaboracion);
    return colaboracion;
  }
}

export default Proyecto;