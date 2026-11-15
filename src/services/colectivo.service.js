import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';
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
