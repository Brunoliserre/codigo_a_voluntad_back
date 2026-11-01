import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import * as ubicacionesService from './ubicaciones.service.js';

export const listarColectivos = async () => colectivosRepo.findAll();

export const obtenerColectivo = async (id) => {
  const colectivo = await colectivosRepo.findById(id);
  if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`);
  return colectivo;
};

export const crearColectivo = async ({ localidadId, nombre, descripcion, tipoColectivo }) => {
  const ubicacion = localidadId ? ubicacionesService.resolverUbicacion(localidadId) : null;

  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

export const guardar = async (colectivo) => colectivosRepo.save(colectivo);
