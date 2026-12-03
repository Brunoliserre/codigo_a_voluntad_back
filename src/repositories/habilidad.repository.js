import { HabilidadModel } from './schemas/habilidad.schema.js';
import { aDocumento, aEntidad } from './mappers/habilidad.mapper.js';
import { normalizarTitulo } from '../domain/habilidad/habilidad.js';
import { HabilidadDuplicadaError } from '../errors/HabilidadDuplicadaError.js';

export const findAll = async () => {
  const docs = await HabilidadModel.find();
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await HabilidadModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

export const findByIds = async (ids) => {
  const docs = await HabilidadModel.find({ id: { $in: ids } });
  return docs.map(aEntidad);
};

export const findByCodigos = async (codigos) => {
  const docs = await HabilidadModel.find({ codigo: { $in: codigos } });
  return docs.map(aEntidad);
};

// Las que chocan con un título ya normalizado: tienen ese código o ese título normalizado
export const findByCodigoOTitulo = async (normalizado) => {
  const docs = await HabilidadModel.find({
    $or: [{ codigo: normalizado }, { tituloNormalizado: normalizado }],
  });
  return docs.map(aEntidad);
};

const CLAVE_DUPLICADA = 11000;
// Solo los índices del título y del código son un 409 de habilidad duplicada: otro índice unique
// que se agregue más adelante no tiene que salir con ese mensaje
const chocaConElTitulo = (error) =>
  error?.code === CLAVE_DUPLICADA &&
  Boolean(error.keyPattern?.codigo || error.keyPattern?.tituloNormalizado);

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma
// operación. Si dos pedidos a la vez pasan el chequeo del service, el índice unique de codigo o de
// tituloNormalizado rechaza al segundo y se responde el mismo 409 que da el chequeo
export const save = async (habilidad) => {
  try {
    await HabilidadModel.updateOne({ id: habilidad.id }, aDocumento(habilidad), {
      upsert: true,
      runValidators: true,
    });
  } catch (error) {
    if (chocaConElTitulo(error)) {
      throw new HabilidadDuplicadaError(normalizarTitulo(habilidad.titulo));
    }
    throw error;
  }
  return habilidad;
};

export const _reset = async () => HabilidadModel.deleteMany({});
