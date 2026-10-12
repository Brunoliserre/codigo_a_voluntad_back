import { Habilidad } from '../../domain/habilidad/habilidad.js';

export const aDocumento = (habilidad) => ({
  titulo: habilidad.titulo,
  codigo: habilidad.codigo,
  descripcion: habilidad.descripcion,
});

export const aEntidad = (doc) =>
  new Habilidad({
    id: doc._id.toString(),
    titulo: doc.titulo,
    codigo: doc.codigo,
    descripcion: doc.descripcion,
  });