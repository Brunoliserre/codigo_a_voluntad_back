import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const listarColectivos = () => colectivosRepo.findAll();

export const obtenerColectivo = (id) => {
  const colectivo = colectivosRepo.findById(id);
  if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`, 'COLECTIVO_NOT_FOUND');
  return colectivo;
};

export const crearColectivo = ({ nombre, descripcion, ubicacion, tipoColectivo }) => {
  if (!nombre || !descripcion || !tipoColectivo) {
    throw new DatosInvalidosError('nombre, descripcion y tipoColectivo son requeridos');
  }

  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

export const guardar = (colectivo) => colectivosRepo.save(colectivo);