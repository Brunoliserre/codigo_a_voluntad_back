import { MensajeInterno } from '../../domain/mensajeria/mensaje-interno.js';
import { IntentoDeEnvio } from '../../domain/mensajeria/intento-de-envio.js';

export const aDocumento = (mensaje) => ({
  colectivoId: mensaje.colectivoId,
  colaboradoraId: mensaje.colaboradoraId,
  proyectoId: mensaje.proyectoId,
  perfilId: mensaje.perfilId,
  enviadoPorId: mensaje.enviadoPorId,
  contenido: mensaje.contenido,
  fecha: mensaje.fecha,
  leido: mensaje.leido,
  intentosDeEnvio: mensaje.intentosDeEnvio.map((i) => ({
    tipoMedio: i.tipoMedio,
    estado: i.estado,
    fecha: i.fecha,
  })),
});

export const aEntidad = (doc) =>
  new MensajeInterno({
    id: doc._id.toString(),
    colectivoId: doc.colectivoId.toString(),
    colaboradoraId: doc.colaboradoraId.toString(),
    proyectoId: doc.proyectoId.toString(),
    perfilId: doc.perfilId?.toString() ?? null,
    enviadoPorId: doc.enviadoPorId ?? null,
    contenido: doc.contenido,
    fecha: doc.fecha,
    leido: doc.leido,
    intentosDeEnvio: doc.intentosDeEnvio.map(
      (i) => new IntentoDeEnvio({ tipoMedio: i.tipoMedio, estado: i.estado, fecha: i.fecha })
    ),
  });
