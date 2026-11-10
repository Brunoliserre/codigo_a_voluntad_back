import { randomUUID } from 'node:crypto';
import { Estado } from './estado.js';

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
    busquedaAbierta = true,
    busquedaHasta = null,
  }) {
    this.id = id;
    this.titulo = titulo;
    this.descripcion = descripcion;
    this.estado = estado;
    this.perfiles = perfiles;
    this.colectivoId = colectivoId;
    this.colaboraciones = colaboraciones;
    this.logros = logros;
    this.enlaceSistema = enlaceSistema;
    this.enlaceCodigoFuente = enlaceCodigoFuente;
    this.busquedaAbierta = busquedaAbierta;
    this.busquedaHasta = busquedaHasta;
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

  finalizar() {
    this.estado = Estado.FINALIZADO;
  }

  estaFinalizado() {
    return this.estado === Estado.FINALIZADO;
  }

  // busquedaHasta es la fecha límite de la convocatoria; null significa sin fecha.
  abrirBusqueda(hasta = null) {
    this.busquedaAbierta = true;
    this.busquedaHasta = hasta;
  }

  cerrarBusqueda() {
    this.busquedaAbierta = false;
  }

  // Solo un proyecto activo con la búsqueda abierta y en fecha recibe postulaciones
  aceptaPostulaciones(hoy = new Date()) {
    if (this.estado !== Estado.ACTIVO) return false;
    if (!this.busquedaAbierta) return false;
    return this.busquedaHasta === null || hoy <= this.busquedaHasta;
  }
}
