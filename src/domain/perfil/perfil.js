export class Perfil {
  constructor({
    id = null,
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
    return this.habilidadesRequeridas.some((req => codigos.includes(req.codigo)))
  }
  
  asignarId(id) {
    this.id = id;
  }
}
