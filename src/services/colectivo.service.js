import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';

export const listarColectivos = () => colectivosRepo.findAll();

export const obtenerColectivo = (id) =>
  colectivosRepo.findById(id).then((colectivo) => {
    if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`);
    return colectivo;
  });

export const crearColectivo = ({ nombre, descripcion, ubicacion, tipoColectivo }) => {
  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

export const guardar = (colectivo) => colectivosRepo.save(colectivo);
