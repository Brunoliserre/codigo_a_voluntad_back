import { Habilidad } from '../../domain/habilidad/habilidad.js';

export const aDocumento = (habilidad) => ({
  id: habilidad.id,
  titulo: habilidad.titulo,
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
