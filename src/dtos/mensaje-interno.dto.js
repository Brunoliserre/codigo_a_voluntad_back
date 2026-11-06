// Solo el tipo de medio, el estado y la fecha: el valor del contacto es privado y ni siquiera
// existe en el intento, así que no puede filtrarse por acá
const desdeIntento = (intento) => ({
  medio: intento.tipoMedio,
  estado: intento.estado,
  fecha: intento.fecha.toISOString(),
});

export const desde = (mensaje) => ({
  id: mensaje.id,
  colectivoId: mensaje.colectivoId,
  proyectoId: mensaje.proyectoId,
  perfilId: mensaje.perfilId,
  enviadoPorId: mensaje.enviadoPorId,
  contenido: mensaje.contenido,
  fecha: mensaje.fecha.toISOString(),
  leido: mensaje.leido,
  envioExterno: {
    estado: mensaje.estadoEntregaExterna(),
    intentos: mensaje.intentosDeEnvio.map(desdeIntento),
  },
});

export const desdeLista = (mensajes) => mensajes.map(desde);
