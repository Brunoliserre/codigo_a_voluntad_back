import { Colectivo } from '../../domain/colectivo/colectivo.js';
import { Ubicacion } from '../../domain/colectivo/ubicacion.js';

// Solo se guardan los ids: los nombres se buscan en el snapshot de Geo al leer
const ubicacionADocumento = (ubicacion) => ({
  provinciaId: ubicacion.provinciaId,
  municipioId: ubicacion.municipioId,
  localidadId: ubicacion.localidadId,
});

export const aDocumento = (colectivo) => ({
  id: colectivo.id,
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  tipoColectivo: colectivo.tipoColectivo,
  ubicacion: colectivo.ubicacion ? ubicacionADocumento(colectivo.ubicacion) : null,
});

export const aEntidad = (doc) =>
  new Colectivo({
    id: doc.id,
    nombre: doc.nombre,
    descripcion: doc.descripcion,
    tipoColectivo: doc.tipoColectivo,
    ubicacion: doc.ubicacion
      ? new Ubicacion({
          provinciaId: doc.ubicacion.provinciaId,
          municipioId: doc.ubicacion.municipioId,
          localidadId: doc.ubicacion.localidadId,
        })
      : null,
  });
