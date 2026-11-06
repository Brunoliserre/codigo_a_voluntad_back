import { MensajeInterno } from '../../domain/mensajeria/mensaje-interno.js';
import { IntentoDeEnvio } from '../../domain/mensajeria/intento-de-envio.js';

export const aDocumento = (mensaje) => ({
  id: mensaje.id,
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
    id: doc.id,
    colectivoId: doc.colectivoId,
    colaboradoraId: doc.colaboradoraId,
    proyectoId: doc.proyectoId,
    perfilId: doc.perfilId ?? null,
    enviadoPorId: doc.enviadoPorId ?? null,
    contenido: doc.contenido,
    fecha: doc.fecha,
    leido: doc.leido,
    intentosDeEnvio: doc.intentosDeEnvio.map(
      (i) => new IntentoDeEnvio({ tipoMedio: i.tipoMedio, estado: i.estado, fecha: i.fecha })
    ),
  });
