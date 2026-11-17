import { randomUUID } from 'node:crypto';
import { Estado } from './estado.js';

// Los datos del proyecto que se reemplazan tal cual; el estado tiene su método
const DATOS_EDITABLES = ['titulo', 'descripcion', 'enlaceSistema', 'enlaceCodigoFuente'];

export class Proyecto {
  constructor({
    id = randomUUID(),
    titulo,
    descripcion,
    estado = Estado.ACTIVO,
    perfiles = [],
    colectivoId = null,
    colaboraciones = [],
    logros = [],
    enlaceSistema = null,
    enlaceCodigoFuente = null,
    version = 0,
  }) {
    this.id = id;
    this.titulo = titulo;
    this.descripcion = descripcion;
    this.estado = estado;
    this.perfiles = perfiles;
    this.colectivoId = colectivoId;
    this.colaboraciones = colaboraciones;
    // Se completa al leer (no se persiste): el colectivo dueño, para mostrar su nombre
    this.colectivo = null;
    // Se completa al leer, solo cuando lo ve el colectivo dueño: cuántas postulaciones esperan su
    // respuesta. null = no corresponde mostrarlo
    this.pendientes = null;
    this.logros = logros;
    this.enlaceSistema = enlaceSistema;
    this.enlaceCodigoFuente = enlaceCodigoFuente;
    // Cuántas veces se guardó (0 si todavía no). La usa el repositorio para no pisar el cambio de
    // otro pedido que guardó el proyecto mientras tanto
    this.version = version;
  }

  cargarColectivo(colectivo) {
    this.colectivo = colectivo;
  }

  cargarPendientes(cantidad) {
    this.pendientes = cantidad;
  }

  cargarColaboracion(colaboracion) {
    this.colaboraciones.push(colaboracion);
  }

  cargarPerfil(perfil) {
    this.perfiles.push(perfil);
  }

  buscarPerfil(perfilId) {
    return this.perfiles.find((p) => p.id === perfilId) ?? null;
  }

  quitarPerfil(perfilId) {
    this.perfiles = this.perfiles.filter((p) => p.id !== perfilId);
  }

  buscarLogro(logroId) {
    return this.logros.find((l) => l.id === logroId) ?? null;
  }

  quitarLogro(logroId) {
    this.logros = this.logros.filter((l) => l.id !== logroId);
  }

  cargarLogro(logro) {
    this.logros.push(logro);
  }

  porcentajeActual() {
    if (this.logros.length === 0) return 0;

    return this.logros.at(-1).porcentajeConcrecion;
  }

  // Solo cambia los campos presentes: undefined deja el valor como está y null borra un enlace
  cambiarDatos(cambios) {
    for (const campo of DATOS_EDITABLES) {
      if (cambios[campo] !== undefined) this[campo] = cambios[campo];
    }
  }

  finalizar() {
    this.estado = Estado.FINALIZADO;
  }

  estaFinalizado() {
    return this.estado === Estado.FINALIZADO;
  }

  // Un perfil recibe postulaciones si el proyecto está activo y la búsqueda del perfil está abierta y
  // en fecha (Perfil#aceptaPostulaciones). Un proyecto finalizado, pausado o cancelado no recibe
  // en ninguno de sus perfiles
  perfilAceptaPostulaciones(perfil, hoy = new Date()) {
    return this.estado === Estado.ACTIVO && perfil.aceptaPostulaciones(hoy);
  }

  // Un proyecto recibe postulaciones si alguno de sus perfiles las recibe
  aceptaPostulaciones(hoy = new Date()) {
    return this.perfiles.some((perfil) => this.perfilAceptaPostulaciones(perfil, hoy));
  }
}
