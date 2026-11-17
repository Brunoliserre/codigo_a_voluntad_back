import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { SnapshotNoDisponibleError } from '../errors/SnapshotNoDisponibleError.js';
import * as ubicacionesService from './ubicaciones.service.js';

// El repository devuelve la ubicación con solo los ids: acá se le agregan los nombres del snapshot
const conUbicacionCompleta = (colectivo) => {
  if (colectivo.ubicacion) {
    colectivo.ubicacion = ubicacionesService.completarUbicacion(colectivo.ubicacion);
  }
  return colectivo;
};

// Devuelve una página de resultados junto con el total, igual que el resto de los listados
export const listarColectivos = async ({ q, pagina = 1, limite = 10, orden } = {}) => {
  const [colectivos, total] = await Promise.all([
    colectivosRepo.findAll({ q, pagina, limite, orden }),
    colectivosRepo.count({ q }),
  ]);
  return { resultados: colectivos.map(conUbicacionCompleta), pagina, limite, total };
};

// Sin nombres de ubicación: alcanza para verificar que el colectivo existe
export const obtenerColectivo = async (id) => {
  const colectivo = await colectivosRepo.findById(id);
  if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`);
  return colectivo;
};

// Los que existen: un id que no está simplemente no figura en el resultado
export const obtenerColectivosPorIds = async (ids) =>
  ids.length === 0 ? [] : colectivosRepo.findByIds(ids);

// Para los listados públicos (proyectos): si el snapshot de Geo no está, la ubicación sale con los
// ids y los nombres en null, en vez de un 503 que tire todo el listado por un dato accesorio
const conUbicacionSiHaySnapshot = (colectivo) => {
  try {
    return conUbicacionCompleta(colectivo);
  } catch (error) {
    if (error instanceof SnapshotNoDisponibleError) return colectivo;
    throw error;
  }
};

export const obtenerColectivosConUbicacionPorIds = async (ids) =>
  (await obtenerColectivosPorIds(ids)).map(conUbicacionSiHaySnapshot);

// Ids de los colectivos que actúan en una provincia: los de la provincia y los de alcance nacional
export const obtenerIdsDeColectivosDeProvincia = (provinciaId) =>
  colectivosRepo.findIdsByProvincia(provinciaId);

export const obtenerColectivoConUbicacion = async (id) =>
  conUbicacionCompleta(await obtenerColectivo(id));

export const crearColectivo = async ({ localidadId, nombre, descripcion, tipoColectivo }) => {
  const ubicacion = localidadId ? ubicacionesService.resolverUbicacion(localidadId) : null;

  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

// Solo cambia lo que viene. localidadId en undefined deja la ubicación como está y en null la
// borra. Al final se completan los nombres: si la localidad no cambió, de la base vuelven solo ids
export const actualizarColectivo = async (
  id,
  { nombre, descripcion, tipoColectivo, localidadId }
) => {
  const colectivo = await obtenerColectivo(id);

  if (nombre !== undefined) colectivo.nombre = nombre;
  if (descripcion !== undefined) colectivo.descripcion = descripcion;
  if (tipoColectivo !== undefined) colectivo.tipoColectivo = tipoColectivo;
  if (localidadId !== undefined) {
    colectivo.ubicacion = localidadId ? ubicacionesService.resolverUbicacion(localidadId) : null;
  }

  return conUbicacionCompleta(await colectivosRepo.save(colectivo));
};

// Solo para deshacer un alta que quedó a medias (registro sin cuenta). No es una baja de la plataforma
export const eliminarColectivo = (id) => colectivosRepo.deleteById(id);

export const guardar = async (colectivo) => colectivosRepo.save(colectivo);
