import * as geoSnapshot from '../clients/geo.snapshot.js';
import { aUbicacion } from '../clients/mappers/ubicacion.mappers.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const resolverUbicacion = (localidadId) => {
  const localidad = geoSnapshot.obtenerLocalidad(localidadId);
  if (!localidad) throw new DatosInvalidosError(`No existe la localidad ${localidadId}`);
  return aUbicacion(localidad);
};

// De la base vuelve una ubicación con solo los ids: los nombres se buscan en el snapshot.
// Si la localidad ya no figura en Geo se devuelve como está, con los nombres en null.
export const completarUbicacion = (ubicacion) => {
  const localidad = geoSnapshot.obtenerLocalidad(ubicacion.localidadId);
  return localidad ? aUbicacion(localidad) : ubicacion;
};
