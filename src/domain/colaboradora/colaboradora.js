import { randomUUID } from 'node:crypto';
import { TipoMedioDeContacto } from './tipo-medio-de-contacto.js';

// Orden en que se prueban los medios, después del preferido
const PRIORIDAD_DE_MEDIOS = [
  TipoMedioDeContacto.EMAIL,
  TipoMedioDeContacto.WHATSAPP,
  TipoMedioDeContacto.SMS,
];

// Los datos del perfil que se reemplazan tal cual: no tienen reglas propias
const DATOS_PERSONALES = [
  'nombre',
  'apellido',
  'nickname',
  'cuentaGithub',
  'cuentaGitlab',
  'presentacion',
];

export class Colaboradora {
  constructor({
    id = randomUUID(),
    nombre = null,
    apellido = null,
    nickname = null,
    cuentaGithub = null,
    cuentaGitlab = null,
    presentacion = null,
    mediosDeContacto = [],
    aceptaMensajesInternos = false,
    aceptaNotificacionesExternas = false,
    medioPreferido = null,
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
    this.aceptaNotificacionesExternas = aceptaNotificacionesExternas;
    this.medioPreferido = medioPreferido;
    this.pronombres = pronombres;
    this.habilidades = habilidades;
    this.colaboraciones = colaboraciones;
  }

  get nombreVisible() {
    return this.nickname ?? `${this.nombre} ${this.apellido ?? ''}`.trim();
  }

  // Una colaboradora se identifica con un nickname o con nombre y apellido completos
  tieneIdentificacion() {
    return Boolean(this.nickname || (this.nombre && this.apellido));
  }

  // Solo cambia los campos presentes: undefined deja el valor como está y null lo borra
  cambiarDatosPersonales(cambios) {
    for (const campo of DATOS_PERSONALES) {
      if (cambios[campo] !== undefined) this[campo] = cambios[campo];
    }
  }

  reemplazarMediosDeContacto(medios) {
    this.mediosDeContacto = medios;
  }

  reemplazarPronombres(pronombres) {
    this.pronombres = pronombres;
  }

  reemplazarHabilidades(habilidades) {
    this.habilidades = habilidades;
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

  puedeRecibirNotificacionesExternas() {
    return this.aceptaNotificacionesExternas;
  }

  cambiarPreferenciaDeNotificacionesExternas(acepta) {
    this.aceptaNotificacionesExternas = acepta;
  }

  cambiarMedioPreferido(tipo) {
    this.medioPreferido = tipo;
  }

  tieneMediosDeContacto() {
    return this.mediosDeContacto.length > 0;
  }

  tieneMedioDeTipo(tipo) {
    return this.mediosDeContacto.some((m) => m.tipo === tipo);
  }

  // Lo externo replica los mensajes internos: no se puede aceptar lo primero sin lo segundo
  consentimientoExternoCoherente() {
    return !this.aceptaNotificacionesExternas || this.aceptaMensajesInternos;
  }

  // Primero el tipo preferido y después el resto por prioridad fija. Dentro de un mismo tipo,
  // en el orden en que se registraron.
  mediosEnOrdenDeEnvio() {
    const orden = this.medioPreferido
      ? [this.medioPreferido, ...PRIORIDAD_DE_MEDIOS.filter((t) => t !== this.medioPreferido)]
      : PRIORIDAD_DE_MEDIOS;

    return orden.flatMap((tipo) => this.mediosDeContacto.filter((m) => m.tipo === tipo));
  }
}
