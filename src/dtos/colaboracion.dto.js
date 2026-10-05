export const desde = (colaboracion) => ({
  id: colaboracion.id,
  fechaInicio: colaboracion.fechaInicio.toISOString(),
  proyecto: {
    id: colaboracion.proyecto.id,
    titulo: colaboracion.proyecto.titulo,
    estado: colaboracion.proyecto.estado,
  },
  colaboradora: {
    id: colaboracion.colaboradora.id,
    nombreVisible: colaboracion.colaboradora.nombreVisible,
    datoContacto: colaboracion.colaboradora.datoContacto,
  },
});

export const desdeLista = (colaboraciones) => colaboraciones.map(desde);
