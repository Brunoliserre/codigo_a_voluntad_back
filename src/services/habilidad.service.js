import * as habilidadesRepo from '../repositories/habilidad.repository.js';
import { Habilidad } from '../domain/habilidad/habilidad.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const listarHabilidades = () => habilidadesRepo.findAll();

export const obtenerHabilidad = (id) =>
  habilidadesRepo.findById(id).then((habilidad) => {
    if (!habilidad) throw new NotFoundError(`No existe la habilidad con el id ${id}`);
    return habilidad;
  });

export const obtenerPorIds = (ids = []) =>
  habilidadesRepo.findByIds(ids).then((habilidades) => {
    if (habilidades.length !== ids.length) {
      const idsEncontrados = habilidades.map((h) => h.id);
      const idsInexistentes = ids.filter((id) => !idsEncontrados.includes(id));
      throw new DatosInvalidosError(
        `No existen las siguientes habilidades: ${idsInexistentes.join(', ')}`
      );
    }
    return habilidades;
  });

export const crearHabilidad = ({ titulo, descripcion }) => {
  const codigo = titulo.toLowerCase().replace(/\s+/g, '_');

  return habilidadesRepo.findByCodigo(codigo).then((existente) => {
    if (existente) {
      throw new DatosInvalidosError(`Ya existe una habilidad con el código ${codigo}`);
    }
    return habilidadesRepo.save(new Habilidad({ titulo, codigo, descripcion }));
  });
};
