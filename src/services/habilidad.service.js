import * as habilidadesRepo from '../repositories/habilidad.repository.js';
import { Habilidad } from '../domain/habilidad.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const listarHabilidades = () => habilidadesRepo.findAll();

export const obtenerHabilidad = (id) => {
  const habilidad = habilidadesRepo.findById(id);
  if (!habilidad) throw new NotFoundError(`No existe la habilidad con el id ${id}`, 'HABILIDAD_NOT_FOUND');
  return habilidad;
};

export const obtenerPorIds = (ids = []) => habilidadesRepo.findByIds(ids);

export const crearHabilidad = ({ titulo, descripcion }) => {
  if (!titulo || !descripcion) {
    throw new DatosInvalidosError('titulo y descripcion son requeridos');
  }

  const codigo = titulo.toLowerCase().replace(/\s+/g, '_');

  if (habilidadesRepo.findByCodigo(codigo)) {
    throw new DatosInvalidosError(
      `Ya existe una habilidad con el código ${codigo}`,
      'HABILIDAD_DUPLICADA'
    );
  }

  const habilidad = new Habilidad({ titulo, codigo, descripcion });
  return habilidadesRepo.save(habilidad);
};
