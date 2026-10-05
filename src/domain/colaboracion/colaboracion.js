export class Colaboracion {
  constructor({ id = null, proyecto, colaboradora, fechaInicio = new Date() }) {
    this.id = id;
    this.proyecto = proyecto;
    this.colaboradora = colaboradora;
    this.fechaInicio = fechaInicio;
  }

  asignarId(id) {
    this.id = id;
  }
}
