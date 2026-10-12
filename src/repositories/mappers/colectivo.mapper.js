import { Colectivo } from '../../domain/colectivo/colectivo.js';
import { Ubicacion } from '../../domain/colectivo/ubicacion.js';

const ubicacionADocumento = (ubicacion) => ({
  provinciaId: ubicacion.provinciaId,
  provinciaNombre: ubicacion.provinciaNombre,
  municipioId: ubicacion.municipioId,
  municipioNombre: ubicacion.municipioNombre,
  localidadId: ubicacion.localidadId,
  localidadNombre: ubicacion.localidadNombre,
});

export const aDocumento = (colectivo) => ({
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  tipoColectivo: colectivo.tipoColectivo,
  ubicacion: colectivo.ubicacion ? ubicacionADocumento(colectivo.ubicacion) : null,
});

export const aEntidad = (doc) =>
  new Colectivo({
    id: doc._id.toString(),
    nombre: doc.nombre,
    descripcion: doc.descripcion,
    tipoColectivo: doc.tipoColectivo,
    ubicacion: doc.ubicacion
      ? new Ubicacion({
          provinciaId: doc.ubicacion.provinciaId,
          provinciaNombre: doc.ubicacion.provinciaNombre,
          municipioId: doc.ubicacion.municipioId,
          municipioNombre: doc.ubicacion.municipioNombre,
          localidadId: doc.ubicacion.localidadId,
          localidadNombre: doc.ubicacion.localidadNombre,
        })
      : null,
  });
