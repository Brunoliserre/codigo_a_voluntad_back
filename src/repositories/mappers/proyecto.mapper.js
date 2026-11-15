import { Proyecto } from '../../domain/proyecto/proyecto.js';
import { Perfil } from '../../domain/perfil/perfil.js';
import { Compromiso } from '../../domain/compromiso/compromiso.js';
import { Logro } from '../../domain/proyecto/logro.js';
import { aEntidadesEnOrden as habilidadesAEntidades } from './habilidad.mapper.js';

export const aDocumento = (proyecto) => ({
  id: proyecto.id,
  titulo: proyecto.titulo,
  descripcion: proyecto.descripcion,
  estado: proyecto.estado,
  colectivoId: proyecto.colectivoId,
  enlaceSistema: proyecto.enlaceSistema,
  enlaceCodigoFuente: proyecto.enlaceCodigoFuente,
  busquedaAbierta: proyecto.busquedaAbierta,
  busquedaHasta: proyecto.busquedaHasta,
  perfiles: proyecto.perfiles.map((p) => ({
    id: p.id,
    descripcion: p.descripcion,
    compromiso: { unidad: p.compromiso.unidad, cantidad: p.compromiso.cantidad },
    modalidades: p.modalidades,
    habilidadesRequeridasIds: p.habilidadesRequeridas.map((h) => h.id),
    habilidadesOpcionalesIds: p.habilidadesOpcionales.map((h) => h.id),
    cupo: p.cupo,
  })),
  logros: proyecto.logros.map((l) => ({
    id: l.id,
    descripcion: l.descripcion,
    porcentajeConcrecion: l.porcentajeConcrecion,
    fecha: l.fecha,
  })),
});

export const aEntidad = (doc) =>
  new Proyecto({
    id: doc.id,
    titulo: doc.titulo,
    descripcion: doc.descripcion,
    estado: doc.estado,
    colectivoId: doc.colectivoId,
    enlaceSistema: doc.enlaceSistema,
    enlaceCodigoFuente: doc.enlaceCodigoFuente,
    busquedaAbierta: doc.busquedaAbierta,
    busquedaHasta: doc.busquedaHasta,
    version: doc.version ?? 0,
    perfiles: doc.perfiles.map(
      (p) =>
        new Perfil({
          id: p.id,
          descripcion: p.descripcion,
          compromiso: new Compromiso(p.compromiso),
          modalidades: [...p.modalidades],
          habilidadesRequeridas: habilidadesAEntidades(
            p.habilidadesRequeridasIds,
            p.habilidadesRequeridas
          ),
          habilidadesOpcionales: habilidadesAEntidades(
            p.habilidadesOpcionalesIds,
            p.habilidadesOpcionales
          ),
          cupo: p.cupo,
        })
    ),
    logros: doc.logros.map(
      (l) =>
        new Logro({
          id: l.id,
          descripcion: l.descripcion,
          porcentajeConcrecion: l.porcentajeConcrecion,
          fecha: l.fecha,
        })
    ),
  });
