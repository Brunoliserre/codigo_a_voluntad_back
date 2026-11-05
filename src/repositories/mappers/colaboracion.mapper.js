import { Colaboracion } from '../../domain/colaboracion/colaboracion.js';
import { aEntidad as proyectoAEntidad } from './proyecto.mapper.js';
import { aEntidad as colaboradoraAEntidad } from './colaboradora.mapper.js';
import { aEntidadesEnOrden as habilidadesAEntidades } from './habilidad.mapper.js';

export const aDocumento = (colaboracion) => ({
  id: colaboracion.id,
  proyectoId: colaboracion.proyecto.id,
  perfilId: colaboracion.perfil.id,
  colaboradoraId: colaboracion.colaboradora.id,
  fechaInicio: colaboracion.fechaInicio,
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
    fechaInicio: doc.fechaInicio,
    anonima: doc.anonima,
  });
};