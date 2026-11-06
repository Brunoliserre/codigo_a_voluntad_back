import { randomUUID } from 'node:crypto';
import { EstadoEntregaExterna } from './estado-entrega-externa.js';

export class MensajeInterno {
  constructor({
    id = randomUUID(),
    colectivoId = null,
    colaboradoraId = null,
    proyectoId = null,
    perfilId = null,
    contenido,
    fecha = new Date(),
    leido = false,
    intentosDeEnvio = [],
  }) {
    this.id = id;
    this.colectivoId = colectivoId;
    this.colaboradoraId = colaboradoraId;
    this.proyectoId = proyectoId;
    this.perfilId = perfilId;
    this.contenido = contenido;
    this.fecha = fecha;
    this.leido = leido;
    this.intentosDeEnvio = intentosDeEnvio;
  }

  marcarLeido() {
    this.leido = true;
  }

  perteneceA(colaboradoraId) {
    return this.colaboradoraId === colaboradoraId;
  }

  registrarIntento(intento) {
    this.intentosDeEnvio.push(intento);
  }

  // Se deduce de los intentos en vez de guardarse aparte: así nunca puede contradecirlos
  estadoEntregaExterna() {
    if (this.intentosDeEnvio.length === 0) return EstadoEntregaExterna.NO_APLICA;

    return this.intentosDeEnvio.some((i) => i.fueExitoso())
      ? EstadoEntregaExterna.ENVIADA
      : EstadoEntregaExterna.FALLIDA;
  }
}
