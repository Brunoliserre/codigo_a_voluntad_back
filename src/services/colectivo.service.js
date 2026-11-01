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

export const listarColectivos = async () =>
  (await colectivosRepo.findAll()).map(conUbicacionCompleta);

// Sin nombres de ubicación: alcanza para verificar que el colectivo existe
export const obtenerColectivo = async (id) => {
  const colectivo = await colectivosRepo.findById(id);
  if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`);
  return colectivo;
};

export const obtenerColectivoConUbicacion = async (id) =>
  conUbicacionCompleta(await obtenerColectivo(id));

export const crearColectivo = async ({ localidadId, nombre, descripcion, tipoColectivo }) => {
  const ubicacion = localidadId ? ubicacionesService.resolverUbicacion(localidadId) : null;

  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

export const guardar = async (colectivo) => colectivosRepo.save(colectivo);
