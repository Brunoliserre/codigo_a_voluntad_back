import * as geoSnapshot from '../clients/geo.snapshot.js';
import { aUbicacion } from '../clients/mappers/ubicacion.mappers.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const resolverUbicacion = (localidadId) => {
  const localidad = geoSnapshot.obtenerLocalidad(localidadId);
  if (!localidad) throw new DatosInvalidosError(`No existe la localidad ${localidadId}`);
  return aUbicacion(localidad);
};
