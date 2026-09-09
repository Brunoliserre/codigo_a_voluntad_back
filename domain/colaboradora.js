export class Colaboradora {
  constructor({
    id = null,
    nombre = null,
    apellido = null,
    nickname,
    cuentaGithub = null,
    cuentaGitlab = null,
    presentacion = null,
    datoContacto,
    pronombres = [],
    habilidades = [],
  }) {
    this.id = id;
    this.nombre = nombre; 
    this.apellido = apellido; 
    this.nickname = nickname;
    this.cuentaGithub = cuentaGithub; 
    this.cuentaGitlab = cuentaGitlab;
    this.presentacion = presentacion; 
    this.datoContacto = datoContacto;
    this.pronombres = pronombres;
    this.habilidades = habilidades;
  }

  anotarseProyecto(proyecto) {
    return proyecto.aceptarColaborador(this);
  }

  esCompatibleCon(proyecto) {
    return this.habilidades.some((h) =>
      proyecto.habilidades.some((ph) => ph.id === h.id)
    );
  }
}
