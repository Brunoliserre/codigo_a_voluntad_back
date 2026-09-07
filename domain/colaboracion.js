export class Colaboracion {
  constructor({ proyectoId = null, colaboradoraId, fechaInicio, colaboradora }) {
    this.proyectoId = proyectoId;
    this.colaboradoraId = colaboradoraId;
    this.fechaInicio = fechaInicio;
    this.colaboradora = colaboradora;
  }

  obtenerContacto() {
    return this.colaboradora.datoContacto;
  }

  
}
