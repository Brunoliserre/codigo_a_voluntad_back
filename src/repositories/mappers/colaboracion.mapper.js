import { Colaboracion } from '../../domain/colaboracion/colaboracion.js';
import { aEntidad as proyectoAEntidad } from './proyecto.mapper.js';
import { aEntidad as colaboradoraAEntidad } from './colaboradora.mapper.js';
import { aEntidad as habilidadAEntidad } from './habilidad.mapper.js';

export const aDocumento = (colaboracion) => ({
  proyectoId: colaboracion.proyecto.id,
  perfilId: colaboracion.perfil.id,
  colaboradoraId: colaboracion.colaboradora.id,
  fechaInicio: colaboracion.fechaInicio,
  anonima: colaboracion.anonima,
});

export const aEntidad = (doc) => {
  const proyecto = proyectoAEntidad(doc.proyectoId);
  const colaboradora = colaboradoraAEntidad(
    doc.colaboradoraId,
    doc.colaboradoraId.habilidadIds.map(habilidadAEntidad)
  );
  const perfil = proyecto.perfiles.find((p) => p.id === doc.perfilId.toString());

  return new Colaboracion({
    id: doc._id.toString(),
    proyecto,
    perfil,
    colaboradora,
    fechaInicio: doc.fechaInicio,
    anonima: doc.anonima,
  });
};