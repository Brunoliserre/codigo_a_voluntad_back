export class Colaboradora {
  constructor({
    id = null,
    nombre = null,
    apellido = null,
    nickname = null,
    cuentaGithub = null,
    cuentaGitlab = null,
    presentacion = null,
    mediosDeContacto = [],
    aceptaMensajesInternos = false,
    pronombres = [],
    habilidades = [],
    colaboraciones = [],
  }) {
    this.id = id;
    this.nombre = nombre;
    this.apellido = apellido;
    this.nickname = nickname;
    this.cuentaGithub = cuentaGithub;
    this.cuentaGitlab = cuentaGitlab;
    this.presentacion = presentacion;
    this.mediosDeContacto = mediosDeContacto;
    this.aceptaMensajesInternos = aceptaMensajesInternos;
    this.pronombres = pronombres;
    this.habilidades = habilidades;
    this.colaboraciones = colaboraciones;
  }

  get nombreVisible() {
    return this.nickname ?? `${this.nombre} ${this.apellido ?? ''}`.trim();
  }

  asignarId(id) {
    this.id = id;
  }

  cargarColaboracion(colaboracion) {
    this.colaboraciones.push(colaboracion);
  }

  puedeRecibirMensajes() {
    return this.aceptaMensajesInternos;
  }

  cambiarPreferenciaDeMensajes(acepta) {
    this.aceptaMensajesInternos = acepta;
  }
}
