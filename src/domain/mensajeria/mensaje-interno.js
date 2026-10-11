export class MensajeInterno {
  constructor({
    id = null,
    colectivoId = null,
    colaboradoraId = null,
    proyectoId = null,
    perfilId = null,
    contenido,
    fecha = new Date(),
    leido = false,
  }) {
    this.id = id;
    this.colectivoId = colectivoId;
    this.colaboradoraId = colaboradoraId;
    this.proyectoId = proyectoId;
    this.perfilId = perfilId;
    this.contenido = contenido;
    this.fecha = fecha;
    this.leido = leido;
  }

  asignarId(id) {
    this.id = id;
  }

  marcarLeido() {
    this.leido = true;
  }

  perteneceA(colaboradoraId) {
    return this.colaboradoraId === colaboradoraId;
  }
}
