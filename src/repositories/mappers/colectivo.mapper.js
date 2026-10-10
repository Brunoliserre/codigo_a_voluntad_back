import { Colectivo } from '../../domain/colectivo/colectivo.js';
import { Ubicacion } from '../../domain/colectivo/ubicacion.js';

export const aDocumento = (colectivo) => ({
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  tipoColectivo: colectivo.tipoColectivo,
  ubicacion: colectivo.ubicacion
    ? {
        provinciaId: colectivo.ubicacion.provinciaId,
        provinciaNombre: colectivo.ubicacion.provinciaNombre,
        localidadId: colectivo.ubicacion.localidadId,
        localidadNombre: colectivo.ubicacion.localidadNombre,
        municipioId: colectivo.ubicacion.municipioId,
        municipioNombre: colectivo.ubicacion.municipioNombre,
      }
    : null,
});

export const aEntidad = (doc) =>
  new Colectivo({
    id: doc._id.toString(),
    nombre: doc.nombre,
    descripcion: doc.descripcion,
    tipoColectivo: doc.tipoColectivo,
    ubicacion: doc.ubicacion ? new Ubicacion(doc.ubicacion) : null,
  });
