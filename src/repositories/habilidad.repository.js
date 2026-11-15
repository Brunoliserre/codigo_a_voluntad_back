import { HabilidadModel } from './schemas/habilidad.schema.js';
import { aDocumento, aEntidad } from './mappers/habilidad.mapper.js';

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

export const findByCodigo = async (codigo) => {
  const doc = await HabilidadModel.findOne({ codigo });
  return doc ? aEntidad(doc) : null;
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (habilidad) => {
  await HabilidadModel.updateOne({ id: habilidad.id }, aDocumento(habilidad), {
    upsert: true,
    runValidators: true,
  });
  return habilidad;
};

export const _reset = async () => HabilidadModel.deleteMany({});
