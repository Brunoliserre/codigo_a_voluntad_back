import { Estado } from './estado.js';

export class Proyecto {
  constructor({
    id = null,
    titulo,
    descripcion,
    compromiso,
    modalidades = [],
    estado = Estado.ACTIVO,
    habilidades = [],
    colectivoId = null,
    colaboraciones = [],
  }) {
    this.id = id;
    this.titulo = titulo;
    this.descripcion = descripcion;
    this.compromiso = compromiso;
    this.modalidades = modalidades;
    this.estado = estado;
    this.habilidades = habilidades;
    this.colectivoId = colectivoId;
    this.colaboraciones = colaboraciones;
  }

  cargarColaboracion(colaboracion) {
    this.colaboraciones.push(colaboracion);
  }

  finalizar() {
    this.estado = Estado.FINALIZADO;
  }

  estaFinalizado() {
    return this.estado === Estado.FINALIZADO;
  }
}