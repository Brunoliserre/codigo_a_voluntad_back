import { randomUUID } from 'node:crypto';
import { EstadoColaboracion, ESTADOS_DE_PARTICIPACION, OrigenBaja } from './estado-colaboracion.js';
import { EstadoColaboracionInvalidoError } from '../../errors/EstadoColaboracionInvalidoError.js';

const exigirPendiente = (colaboracion, accion) => {
  if (!colaboracion.estaPendiente()) {
    throw new EstadoColaboracionInvalidoError(accion, colaboracion.estado);
  }
};

export class Colaboracion {
  constructor({
    id = randomUUID(),
    proyecto,
    perfil,
    colaboradora,
    estado = EstadoColaboracion.PENDIENTE,
    fechaPostulacion = new Date(),
    fechaInicio = null,
    fechaFin = null,
    motivoBaja = null,
    bajaPor = null,
    anonima = false,
  }) {
    this.id = id;
    this.proyecto = proyecto;
    this.perfil = perfil;
    this.colaboradora = colaboradora;
    this.estado = estado;
    this.fechaPostulacion = fechaPostulacion;
    // fechaInicio es el momento en que fue aceptada: mientras está pendiente no tiene
    this.fechaInicio = fechaInicio;
    this.fechaFin = fechaFin;
    this.motivoBaja = motivoBaja;
    this.bajaPor = bajaPor;
    this.anonima = anonima;
  }

  estaPendiente() {
    return this.estado === EstadoColaboracion.PENDIENTE;
  }

  estaAceptada() {
    return this.estado === EstadoColaboracion.ACEPTADA;
  }

  // Pendiente o aceptada: sigue en pie y no admite otra postulación al mismo perfil
  estaActiva() {
    return this.estaPendiente() || this.estaAceptada();
  }

  // Solo una colaboración aceptada ocupa un lugar del cupo del perfil
  ocupaCupo() {
    return this.estaAceptada();
  }

  // Solo una colaboración aceptada comparte los datos de contacto con el colectivo, y solo mientras el
  // proyecto no esté finalizado. Al finalizar, el cierre pasa las aceptadas a FINALIZADA; si ese cierre
  // quedó a medias (un error de Mongo, reintentos agotados), una aceptada que no llegó a cerrarse igual
  // deja de dar acceso
  daAccesoAlContacto() {
    return this.estaAceptada() && !this.proyecto.estaFinalizado();
  }

  // ...y solo con el colectivo dueño del proyecto
  daAccesoAlContactoA(colectivoId) {
    return this.daAccesoAlContacto() && this.proyecto.colectivoId === colectivoId;
  }

  // El colectivo evalúa las postulaciones a ciegas: sabe quién es la persona recién al aceptarla, y
  // lo sigue sabiendo después de la baja (participa o participó). Es independiente de anonima, que
  // solo oculta la identidad en lo público
  revelaIdentidadAlColectivo() {
    return this.esParticipacion();
  }

  // La persona participa o participó del proyecto: la colaboración figura públicamente
  esParticipacion() {
    return ESTADOS_DE_PARTICIPACION.includes(this.estado);
  }

  // En el proyecto figura igual que cualquier otra (sin decir quién la hizo), pero en el perfil de la
  // persona no: ahí mostraría justamente quién la hizo
  figuraEnElPerfilDeLaColaboradora() {
    return this.esParticipacion() && !this.anonima;
  }

  // Un rechazo o una baja son permanentes: la persona no puede volver a postularse a ningún perfil
  // del mismo proyecto
  impideNuevasPostulaciones() {
    return (
      this.estado === EstadoColaboracion.RECHAZADA || this.estado === EstadoColaboracion.FINALIZADA
    );
  }

  aceptar(fecha = new Date()) {
    exigirPendiente(this, 'aceptar');
    this.estado = EstadoColaboracion.ACEPTADA;
    this.fechaInicio = fecha;
  }

  rechazar(fecha = new Date()) {
    exigirPendiente(this, 'rechazar');
    this.estado = EstadoColaboracion.RECHAZADA;
    this.fechaFin = fecha;
  }

  cancelar(fecha = new Date()) {
    exigirPendiente(this, 'cancelar');
    this.estado = EstadoColaboracion.CANCELADA;
    this.fechaFin = fecha;
  }

  // La baja de una aceptada es permanente, la haga el colectivo o la propia persona
  finalizar({ origen, motivo = null, fecha = new Date() }) {
    if (!this.estaAceptada()) {
      throw new EstadoColaboracionInvalidoError('dar de baja', this.estado);
    }
    this.estado = EstadoColaboracion.FINALIZADA;
    this.fechaFin = fecha;
    this.bajaPor = origen;
    this.motivoBaja = motivo;
  }

  cerrarPorFinDelProyecto(fecha = new Date()) {
    if (this.estaAceptada()) {
      this.finalizar({ origen: OrigenBaja.CIERRE_DEL_PROYECTO, fecha });
      return;
    }
    this.cancelar(fecha);
    this.bajaPor = OrigenBaja.CIERRE_DEL_PROYECTO;
  }
}
