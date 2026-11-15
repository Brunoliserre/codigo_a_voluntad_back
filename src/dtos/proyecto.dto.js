// src/dtos/proyecto.dto.js
import * as habilidadDTO from './habilidad.dto.js';

const perfilADTO = (perfil) => ({
  id: perfil.id,
  descripcion: perfil.descripcion,
  compromiso: {
    unidad: perfil.compromiso.unidad,
    cantidad: perfil.compromiso.cantidad,
  },
  modalidades: perfil.modalidades,
  cupo: perfil.cupo,
  habilidadesRequeridas: habilidadDTO.desdeLista(perfil.habilidadesRequeridas),
  habilidadesOpcionales: habilidadDTO.desdeLista(perfil.habilidadesOpcionales),
});

const logroADTO = (logro) => ({
  id: logro.id,
  descripcion: logro.descripcion,
  porcentajeConcrecion: logro.porcentajeConcrecion,
  fecha: logro.fecha.toISOString(),
});

export const desde = (proyecto) => ({
  id: proyecto.id,
  titulo: proyecto.titulo,
  descripcion: proyecto.descripcion,
  estado: proyecto.estado,
  colectivoId: proyecto.colectivoId,
  colectivo: proyecto.colectivo
    ? { id: proyecto.colectivo.id, nombre: proyecto.colectivo.nombre }
    : null,
  enlaceSistema: proyecto.enlaceSistema,
  enlaceCodigoFuente: proyecto.enlaceCodigoFuente,
  busquedaAbierta: proyecto.busquedaAbierta,
  busquedaHasta: proyecto.busquedaHasta?.toISOString() ?? null,
  aceptaPostulaciones: proyecto.aceptaPostulaciones(),
  porcentajeActual: proyecto.porcentajeActual(),
  // Solo lo ve el colectivo dueño: para cualquier otro la clave no existe
  ...(proyecto.pendientes !== null && { pendientes: proyecto.pendientes }),
  perfiles: proyecto.perfiles.map(perfilADTO),
  logros: proyecto.logros.map(logroADTO),
  // Quiénes participan (ACEPTADA, ocupan el perfil) o participaron (FINALIZADA). De una anónima se
  // muestra la contribución pero no quién la hizo
  colaboraciones: proyecto.colaboraciones.map((c) => ({
    id: c.id,
    estado: c.estado,
    perfilId: c.perfil?.id ?? null,
    anonima: c.anonima,
    colaboradora: c.anonima
      ? null
      : { id: c.colaboradora.id, nombreVisible: c.colaboradora.nombreVisible },
    fechaInicio: c.fechaInicio?.toISOString() ?? null,
    fechaFin: c.fechaFin?.toISOString() ?? null,
  })),
});

export const desdeLista = (proyectos) => proyectos.map(desde);
export const desdePerfil = perfilADTO;
export const desdeListaPerfiles = (perfiles) => perfiles.map(perfilADTO);
export const desdeLogro = logroADTO;
export const desdeListaLogros = (logros) => logros.map(logroADTO);
