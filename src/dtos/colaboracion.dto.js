export const desde = (colaboracion) => ({
  id: colaboracion.id,
  fechaInicio: colaboracion.fechaInicio.toISOString(),
  anonima: colaboracion.anonima,
  proyecto: {
    id: colaboracion.proyecto.id,
    titulo: colaboracion.proyecto.titulo,
    estado: colaboracion.proyecto.estado,
  },
  perfil: {
    id: colaboracion.perfil.id,
    descripcion: colaboracion.perfil.descripcion,
    compromiso: {
      unidad: colaboracion.perfil.compromiso.unidad,
      cantidad: colaboracion.perfil.compromiso.cantidad,
    },
    modalidades: colaboracion.perfil.modalidades,
  },
  colaboradora: colaboracion.anonima
    ? null
    : {
        id: colaboracion.colaboradora.id,
        nombreVisible: colaboracion.colaboradora.nombreVisible,
        mediosDeContacto: colaboracion.colaboradora.mediosDeContacto.map((m) => ({
          tipo: m.tipo,
          valor: m.valor,
        })),
      },
});

export const desdeLista = (colaboraciones) => colaboraciones.map(desde);
