import { Proyecto } from '../../domain/proyecto/proyecto.js';
import { Perfil } from '../../domain/perfil/perfil.js';
import { Compromiso } from '../../domain/compromiso/compromiso.js';
import { Logro } from '../../domain/proyecto/logro.js';
import { aEntidad as habilidadAEntidad } from './habilidad.mapper.js';

export const aDocumento = (proyecto) => ({
  titulo: proyecto.titulo,
  descripcion: proyecto.descripcion,
  estado: proyecto.estado,
  colectivoId: proyecto.colectivoId,
  enlaceSistema: proyecto.enlaceSistema,
  enlaceCodigoFuente: proyecto.enlaceCodigoFuente,
  perfiles: proyecto.perfiles.map((p) => ({
    ...(p.id && { _id: p.id }),
    descripcion: p.descripcion,
    compromiso: { unidad: p.compromiso.unidad, cantidad: p.compromiso.cantidad },
    modalidades: p.modalidades,
    habilidadesRequeridasIds: p.habilidadesRequeridas.map((h) => h.id),
    habilidadesOpcionalesIds: p.habilidadesOpcionales.map((h) => h.id),
  })),
  logros: proyecto.logros.map((l) => ({
    ...(l.id && { _id: l.id }),
    descripcion: l.descripcion,
    porcentajeConcrecion: l.porcentajeConcrecion,
    fecha: l.fecha,
  })),
});

export const aEntidad = (doc) =>
  new Proyecto({
    id: doc._id.toString(),
    titulo: doc.titulo,
    descripcion: doc.descripcion,
    estado: doc.estado,
    colectivoId: doc.colectivoId.toString(),
    enlaceSistema: doc.enlaceSistema,
    enlaceCodigoFuente: doc.enlaceCodigoFuente,
    perfiles: doc.perfiles.map(
      (p) =>
        new Perfil({
          id: p._id.toString(),
          descripcion: p.descripcion,
          compromiso: new Compromiso(p.compromiso),
          modalidades: [...p.modalidades],
          habilidadesRequeridas: p.habilidadesRequeridasIds.map(habilidadAEntidad),
          habilidadesOpcionales: p.habilidadesOpcionalesIds.map(habilidadAEntidad),
        })
    ),
    logros: doc.logros.map(
      (l) =>
        new Logro({
          id: l._id.toString(),
          descripcion: l.descripcion,
          porcentajeConcrecion: l.porcentajeConcrecion,
          fecha: l.fecha,
        })
    ),
  });
