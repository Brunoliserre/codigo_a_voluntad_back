import { randomUUID } from 'node:crypto';

export class Perfil {
  constructor({
    id = randomUUID(),
    descripcion,
    compromiso,
    modalidades = [],
    habilidadesRequeridas = [],
    habilidadesOpcionales = [],
    cupo = null,
  }) {
    this.id = id;
    this.descripcion = descripcion;
    this.compromiso = compromiso;
    this.modalidades = modalidades;
    this.habilidadesRequeridas = habilidadesRequeridas;
    this.habilidadesOpcionales = habilidadesOpcionales;
    this.cupo = cupo;
  }

  // cupo es el límite de colaboraciones del perfil; null significa sin límite.
  // Cuentan solo las colaboraciones aceptadas, que le pasa quien las conoce.
  tieneCupoDisponible(aceptadas) {
    return this.cupo === null || aceptadas < this.cupo;
  }

  esCubiertoPor(colaboradora) {
    const codigos = colaboradora.habilidades.map((hab) => hab.codigo);
    return this.habilidadesRequeridas.some((req) => codigos.includes(req.codigo));
  }

  cambiarDescripcion(descripcion) {
    this.descripcion = descripcion;
  }

  cambiarCompromiso(compromiso) {
    this.compromiso = compromiso;
  }

  cambiarModalidades(modalidades) {
    this.modalidades = modalidades;
  }

  cambiarHabilidadesRequeridas(habilidades) {
    this.habilidadesRequeridas = habilidades;
  }

  cambiarHabilidadesOpcionales(habilidades) {
    this.habilidadesOpcionales = habilidades;
  }

  cambiarCupo(cupo) {
    this.cupo = cupo;
  }
}
