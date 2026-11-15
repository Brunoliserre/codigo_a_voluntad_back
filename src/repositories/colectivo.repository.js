import { ColectivoModel } from './schemas/colectivo.schema.js';
import { aDocumento, aEntidad } from './mappers/colectivo.mapper.js';
import { contieneTexto } from './texto.js';

// Con q, solo los que tienen ese texto en el nombre
export const findAll = async ({ q } = {}) => {
  const docs = await ColectivoModel.find(q ? contieneTexto(['nombre'], q) : {});
  return docs.map(aEntidad);
};

// Para completar datos de muchos colectivos de una vez, sin una consulta por cada uno
export const findByIds = async (ids) => {
  const docs = await ColectivoModel.find({ id: { $in: ids } });
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await ColectivoModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (colectivo) => {
  await ColectivoModel.updateOne({ id: colectivo.id }, aDocumento(colectivo), {
    upsert: true,
    runValidators: true,
  });
  return colectivo;
};

export const _reset = async () => ColectivoModel.deleteMany({});
