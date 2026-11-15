import * as habilidadesRepo from '../repositories/habilidad.repository.js';
import { Habilidad } from '../domain/habilidad/habilidad.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import { HabilidadDuplicadaError } from '../errors/HabilidadDuplicadaError.js';

export const listarHabilidades = async () => habilidadesRepo.findAll();

export const obtenerHabilidad = async (id) => {
  const habilidad = await habilidadesRepo.findById(id);
  if (!habilidad) throw new NotFoundError(`No existe la habilidad con el id ${id}`);
  return habilidad;
};

export const obtenerPorIds = async (ids = []) => {
  const habilidades = await habilidadesRepo.findByIds(ids);

  if (habilidades.length !== ids.length) {
    const idsEncontrados = habilidades.map((h) => h.id);
    const idsInexistentes = ids.filter((id) => !idsEncontrados.includes(id));
    throw new DatosInvalidosError(
      `No existen las siguientes habilidades: ${idsInexistentes.join(', ')}`
    );
  }

  return habilidades;
};

// Para filtrar búsquedas: los códigos que no existen no son error, simplemente no coinciden con nada
export const obtenerPorCodigos = async (codigos = []) => habilidadesRepo.findByCodigos(codigos);

export const crearHabilidad = async ({ titulo, descripcion }) => {
  const codigo = titulo.toLowerCase().replace(/\s+/g, '_');

  const existente = await habilidadesRepo.findByCodigo(codigo);
  if (existente) throw new HabilidadDuplicadaError(codigo);

  return habilidadesRepo.save(new Habilidad({ titulo, codigo, descripcion }));
};
