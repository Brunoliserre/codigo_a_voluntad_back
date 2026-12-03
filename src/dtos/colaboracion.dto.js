import * as habilidadDTO from './habilidad.dto.js';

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

// Vista del colectivo dueño del proyecto (GET /proyectos/:id/postulaciones y sus cambios de estado).
// Para evaluar la postulación ve siempre las habilidades y la presentación de la persona. Quién es
// (colaboradora) lo ve desde el principio si la postulación no es anónima; si lo es, recién al
// aceptarla (Colaboracion#revelaIdentidadAlColectivo). El contacto sigue llegando solo al aceptar
export const desdeParaElColectivo = (colaboracion) => ({
  ...desde(colaboracion),
  colaboradora: colaboracion.revelaIdentidadAlColectivo()
    ? {
        id: colaboracion.colaboradora.id,
        nombreVisible: colaboracion.colaboradora.nombreVisible,
      }
    : null,
  postulante: {
    habilidades: habilidadDTO.desdeLista(colaboracion.colaboradora.habilidades),
    presentacion: colaboracion.colaboradora.presentacion,
  },
});

export const desdeListaParaElColectivo = (colaboraciones) =>
  colaboraciones.map(desdeParaElColectivo);
