import { Habilidad, normalizarTitulo } from '../../domain/habilidad/habilidad.js';

// tituloNormalizado no es parte de la entidad: se deriva del título al persistir
export const aDocumento = (habilidad) => ({
  id: habilidad.id,
  titulo: habilidad.titulo,
  tituloNormalizado: normalizarTitulo(habilidad.titulo),
  codigo: habilidad.codigo,
  descripcion: habilidad.descripcion,
});

export const aEntidad = (doc) =>
  new Habilidad({
    id: doc.id,
    titulo: doc.titulo,
    codigo: doc.codigo,
    descripcion: doc.descripcion,
  });

// El populate por id de dominio no garantiza el orden: se respeta el de los ids guardados
export const aEntidadesEnOrden = (ids, docs) =>
  ids
    .map((id) => docs.find((doc) => doc.id === id))
    .filter(Boolean)
    .map(aEntidad);
