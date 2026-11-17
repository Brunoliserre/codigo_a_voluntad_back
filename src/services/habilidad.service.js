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

const codigoDe = (titulo) => titulo.toLowerCase().replace(/\s+/g, '_');

// Un título choca si otra habilidad ya tiene ese código o ese título (normalizado). Después de un
// renombre título y código dejan de coincidir, por eso no alcanza con comparar códigos
const validarTituloLibre = async (titulo, idPropio) => {
  const codigo = codigoDe(titulo);
  const choques = await habilidadesRepo.findByCodigoOTitulo(codigo, titulo);
  if (choques.some((h) => h.id !== idPropio)) throw new HabilidadDuplicadaError(codigo);
  return codigo;
};

export const crearHabilidad = async ({ titulo, descripcion }) => {
  const codigo = await validarTituloLibre(titulo);
  return habilidadesRepo.save(new Habilidad({ titulo, codigo, descripcion }));
};

// Cambia solo el título: el código queda el de alta
export const renombrarHabilidad = async (id, titulo) => {
  const habilidad = await obtenerHabilidad(id);
  await validarTituloLibre(titulo, id);
  habilidad.titulo = titulo;
  return habilidadesRepo.save(habilidad);
};
