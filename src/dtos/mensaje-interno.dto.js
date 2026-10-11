export const desde = (mensaje) => ({
  id: mensaje.id,
  colectivoId: mensaje.colectivoId,
  proyectoId: mensaje.proyectoId,
  perfilId: mensaje.perfilId,
  contenido: mensaje.contenido,
  fecha: mensaje.fecha.toISOString(),
  leido: mensaje.leido,
});

export const desdeLista = (mensajes) => mensajes.map(desde);
