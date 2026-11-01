import { ServicioExternoError } from '../errors/ServicioExternoError.js';

const URL_BASE = process.env.GEO_API_URL;
const TIMEOUT_MS = Number(process.env.GEO_TIMEOUT_MS ?? 30000);

const pedir = async (ruta) => {
  let respuesta;

  try {
    respuesta = await fetch(new URL(ruta, URL_BASE), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ServicioExternoError('No se pudo contactar a la API de Geo');
  }

  if (respuesta.status === 404) return null;

  if (!respuesta.ok) {
    throw new ServicioExternoError(`La API de Geo respondió ${respuesta.status}`);
  }

  return respuesta.json();
};

export const listarProvincias = () => pedir('/provinces');
export const obtenerProvincia = (id) => pedir(`/provinces/${id}`);
export const listarLocalidadesDe = (provinciaId) => pedir(`/provinces/${provinciaId}/locations`);
export const obtenerLocalidad = (id) => pedir(`/locations/${id}`);
export const arbolDeProvincias = () => pedir('/provinces-tree');

// La imagen completa de las ubicaciones: todas las localidades del árbol de provincias, por id.
// Es lo único que el snapshot necesita de Geo.
export const obtenerImagenDeUbicaciones = async () => {
  const arbol = await arbolDeProvincias();
  const localidades = new Map();

  for (const provincia of arbol ?? []) {
    for (const location of provincia.locations ?? []) {
      localidades.set(String(location.id), {
        id: location.id,
        nombre: location.nombre,
        provincia: location.provincia,
        municipio: location.municipio ?? null,
      });
    }
  }

  if (localidades.size === 0) {
    throw new ServicioExternoError('La API de Geo no devolvió ninguna localidad');
  }
  return localidades;
};
