export class Colaboradora {
  constructor({
    id,
    nombre,
    apellido,
    nickname,
    cuentaGithub,
    cuentaGitlab,
    presentacion,
    datoContacto,
    pronombres = [],
    habilidades = [],
  }) {
    this.id = id;
    this.nombre = nombre ?? null;
    this.apellido = apellido ?? null;
    this.nickname = nickname;
    this.cuentaGithub = cuentaGithub ?? null;
    this.cuentaGitlab = cuentaGitlab ?? null;
    this.presentacion = presentacion ?? null;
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
