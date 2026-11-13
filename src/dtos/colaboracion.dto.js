export const desde = (colaboracion) => ({
  id: colaboracion.id,
  estado: colaboracion.estado,
  fechaPostulacion: colaboracion.fechaPostulacion.toISOString(),
  fechaInicio: colaboracion.fechaInicio?.toISOString() ?? null,
  fechaFin: colaboracion.fechaFin?.toISOString() ?? null,
  motivoBaja: colaboracion.motivoBaja,
  bajaPor: colaboracion.bajaPor,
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
      },
});

export const desdeLista = (colaboraciones) => colaboraciones.map(desde);

export const desdePublica = (colaboracion) => {
  const publica = desde(colaboracion);
  delete publica.motivoBaja;
  delete publica.bajaPor;
  return publica;
};

export const desdeListaPublica = (colaboraciones) => colaboraciones.map(desdePublica);
