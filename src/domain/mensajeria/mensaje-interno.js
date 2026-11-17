import { randomUUID } from 'node:crypto';
import { EstadoEntregaExterna } from './estado-entrega-externa.js';

export class MensajeInterno {
  constructor({
    id = randomUUID(),
    colectivoId = null,
    colaboradoraId = null,
    proyectoId = null,
    perfilId = null,
    enviadoPorId = null,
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
    // Usuario (miembro del colectivo) que lo envió. Un colectivo puede tener varias cuentas, así que
    // colectivoId dice en nombre de quién se mandó y enviadoPorId qué persona lo hizo.
    // Es null en los mensajes anteriores al login.
    this.enviadoPorId = enviadoPorId;
    this.contenido = contenido;
    this.fecha = fecha;
    this.leido = leido;
    this.intentosDeEnvio = intentosDeEnvio;
    // Se completan al leer (no se persisten): a quién y de qué proyecto es, para mostrarlo sin que
    // el cliente tenga que pedir cada uno por separado
    this.colectivo = null;
    this.proyecto = null;
  }

  cargarContexto({ colectivo, proyecto }) {
    this.colectivo = colectivo ?? null;
    this.proyecto = proyecto ?? null;
  }

  marcarLeido() {
    this.leido = true;
  }

  // La destinataria puede volver a dejarlo pendiente después de abrirlo
  marcarNoLeido() {
    this.leido = false;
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
