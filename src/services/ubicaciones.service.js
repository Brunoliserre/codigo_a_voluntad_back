import * as geoSnapshot from '../clients/geo.snapshot.js';
import { aUbicacion } from '../clients/mappers/ubicacion.mappers.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import { NotFoundError } from '../errors/NotFoundError.js';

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

// localeCompare en español: comparando con < la ó de "Córdoba" va por su código Unicode y la
// provincia quedaría después de "Corrientes"
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

// El snapshot no trae un listado de provincias: salen de las localidades, sin repetir
export const listarProvincias = () => {
  const provincias = new Map();
  for (const { provincia } of geoSnapshot.listarLocalidades()) {
    provincias.set(String(provincia.id), provincia);
  }
  return [...provincias.values()].sort(porNombre);
};

// Una provincia sin localidades en el snapshot es una provincia que no existe
export const listarLocalidades = (provinciaId) => {
  const localidades = geoSnapshot
    .listarLocalidades()
    .filter((localidad) => String(localidad.provincia.id) === provinciaId)
    .sort(porNombre);
  if (localidades.length === 0) throw new NotFoundError(`No existe la provincia ${provinciaId}`);
  return localidades;
};
