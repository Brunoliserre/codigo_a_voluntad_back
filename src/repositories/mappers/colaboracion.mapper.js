import { Colaboracion } from '../../domain/colaboracion/colaboracion.js';
import { aEntidad as proyectoAEntidad } from './proyecto.mapper.js';
import { aEntidad as colaboradoraAEntidad } from './colaboradora.mapper.js';
import { aEntidadesEnOrden as habilidadesAEntidades } from './habilidad.mapper.js';

export const aDocumento = (colaboracion) => ({
  id: colaboracion.id,
  proyectoId: colaboracion.proyecto.id,
  perfilId: colaboracion.perfil.id,
  colaboradoraId: colaboracion.colaboradora.id,
  estado: colaboracion.estado,
  fechaPostulacion: colaboracion.fechaPostulacion,
  fechaInicio: colaboracion.fechaInicio,
  fechaFin: colaboracion.fechaFin,
  motivoBaja: colaboracion.motivoBaja,
  bajaPor: colaboracion.bajaPor,
  anonima: colaboracion.anonima,
});

export const aEntidad = (doc) => {
  // proyecto y colaboradora son los virtuals poblados por id de dominio
  const proyecto = proyectoAEntidad(doc.proyecto);
  const colaboradora = colaboradoraAEntidad(
    doc.colaboradora,
    habilidadesAEntidades(doc.colaboradora.habilidadIds, doc.colaboradora.habilidades)
  );
  const perfil = proyecto.perfiles.find((p) => p.id === doc.perfilId);

  return new Colaboracion({
    id: doc.id,
    proyecto,
    perfil,
    colaboradora,
    estado: doc.estado,
    // en las colaboraciones viejas la postulación y el inicio fueron el mismo momento
    fechaPostulacion: doc.fechaPostulacion ?? doc.fechaInicio,
    fechaInicio: doc.fechaInicio,
    fechaFin: doc.fechaFin,
    motivoBaja: doc.motivoBaja,
    bajaPor: doc.bajaPor,
    anonima: doc.anonima,
  });
};
