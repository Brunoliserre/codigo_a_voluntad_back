import { randomUUID } from 'node:crypto';

export class Perfil {
  constructor({
    id = randomUUID(),
    descripcion,
    compromiso,
    modalidades = [],
    habilidadesRequeridas = [],
    habilidadesOpcionales = [],
  }) {
    this.id = id;
    this.descripcion = descripcion;
    this.compromiso = compromiso;
    this.modalidades = modalidades;
    this.habilidadesRequeridas = habilidadesRequeridas;
    this.habilidadesOpcionales = habilidadesOpcionales;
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
}
