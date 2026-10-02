import * as habilidadDTO from './habilidad.dto.js';

export const desde = (proyecto) => ({
  id: proyecto.id,
  titulo: proyecto.titulo,
  descripcion: proyecto.descripcion,
  estado: proyecto.estado,
  modalidades: proyecto.modalidades,
  compromiso: proyecto.compromiso
    ? { unidad: proyecto.compromiso.unidad, cantidad: proyecto.compromiso.cantidad }
    : null,
  colectivoId: proyecto.colectivoId,
  habilidades: habilidadDTO.desdeLista(proyecto.habilidades),
  colaboraciones: proyecto.colaboraciones.map((c) => ({
    id: c.id,
    colaboradoraId: c.colaboradora.id,
    nombreVisible: c.colaboradora.nombreVisible,
    datoContacto: c.colaboradora.datoContacto,
    fechaInicio: c.fechaInicio.toISOString(),
  })),
});

export const desdeLista = (proyectos) => proyectos.map(desde);
