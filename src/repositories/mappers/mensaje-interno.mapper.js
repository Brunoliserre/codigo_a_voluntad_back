import { MensajeInterno } from '../../domain/mensajeria/mensaje-interno.js';

export const aDocumento = (mensaje) => ({
  colectivoId: mensaje.colectivoId,
  colaboradoraId: mensaje.colaboradoraId,
  proyectoId: mensaje.proyectoId,
  perfilId: mensaje.perfilId,
  contenido: mensaje.contenido,
  fecha: mensaje.fecha,
  leido: mensaje.leido,
});

export const aEntidad = (doc) =>
  new MensajeInterno({
    id: doc._id.toString(),
    colectivoId: doc.colectivoId.toString(),
    colaboradoraId: doc.colaboradoraId.toString(),
    proyectoId: doc.proyectoId.toString(),
    perfilId: doc.perfilId?.toString() ?? null,
    contenido: doc.contenido,
    fecha: doc.fecha,
    leido: doc.leido,
  });
