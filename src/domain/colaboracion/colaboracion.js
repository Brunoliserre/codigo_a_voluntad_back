export class Colaboracion {
  constructor({
    id = null,
    proyecto,
    perfil,
    colaboradora,
    fechaInicio = new Date(),
    anonima = false,
  }) {
    this.id = id;
    this.proyecto = proyecto;
    this.perfil = perfil;
    this.colaboradora = colaboradora;
    this.fechaInicio = fechaInicio;
    this.anonima = anonima;
  }

  asignarId(id) {
    this.id = id;
  }
}
