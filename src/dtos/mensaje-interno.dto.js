// Solo el tipo de medio, el estado y la fecha: el valor del contacto es privado y ni siquiera
// existe en el intento, así que no puede filtrarse por acá
const desdeIntento = (intento) => ({
  medio: intento.tipoMedio,
  estado: intento.estado,
  fecha: intento.fecha.toISOString(),
});

// Los ids planos se mantienen; los resúmenes embebidos evitan pedidos extra para mostrar el mensaje.
// Son null si el colectivo o el proyecto ya no existen (o el mensaje no tiene perfil).
const resumenDePerfil = (mensaje) => {
  const perfil = mensaje.perfilId ? mensaje.proyecto?.buscarPerfil(mensaje.perfilId) : null;
  return perfil ? { id: perfil.id, descripcion: perfil.descripcion } : null;
};

export const desde = (mensaje) => ({
  id: mensaje.id,
  colectivoId: mensaje.colectivoId,
  proyectoId: mensaje.proyectoId,
  perfilId: mensaje.perfilId,
  enviadoPorId: mensaje.enviadoPorId,
  colectivo: mensaje.colectivo
    ? { id: mensaje.colectivo.id, nombre: mensaje.colectivo.nombre }
    : null,
  proyecto: mensaje.proyecto ? { id: mensaje.proyecto.id, titulo: mensaje.proyecto.titulo } : null,
  perfil: resumenDePerfil(mensaje),
  contenido: mensaje.contenido,
  fecha: mensaje.fecha.toISOString(),
  leido: mensaje.leido,
  envioExterno: {
    estado: mensaje.estadoEntregaExterna(),
    intentos: mensaje.intentosDeEnvio.map(desdeIntento),
  },
});

export const desdeLista = (mensajes) => mensajes.map(desde);
