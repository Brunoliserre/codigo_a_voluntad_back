import { randomUUID } from 'node:crypto';
import { EstadoColaboracion } from './estado-colaboracion.js';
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

  // Solo una colaboración aceptada comparte los datos de contacto con el colectivo
  daAccesoAlContacto() {
    return this.estaAceptada();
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

  // Deshace una aceptación que no pudo sostenerse (el cupo se llenó mientras se aceptaba)
  deshacerAceptacion() {
    if (!this.estaAceptada()) {
      throw new EstadoColaboracionInvalidoError('deshacer la aceptación de', this.estado);
    }
    this.estado = EstadoColaboracion.PENDIENTE;
    this.fechaInicio = null;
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
}
