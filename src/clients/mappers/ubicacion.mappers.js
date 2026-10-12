import { Ubicacion } from '../../domain/colectivo/ubicacion.js';

export const aUbicacion = (location) =>
  new Ubicacion({
    provinciaId: location.provincia.id,
    provinciaNombre: location.provincia.nombre,
    municipioId: location.municipio?.id ?? null,
    municipioNombre: location.municipio?.nombre ?? null,
    localidadId: location.id,
    localidadNombre: location.nombre,
  });
