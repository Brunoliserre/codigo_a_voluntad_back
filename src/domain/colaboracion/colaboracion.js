import { randomUUID } from 'node:crypto';

export class Colaboracion {
  constructor({
    id = randomUUID(),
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
}
