import { ColectivoModel } from './schemas/colectivo.schema.js';
import { aDocumento, aEntidad } from './mappers/colectivo.mapper.js';

export const findAll = async () => {
  const docs = await ColectivoModel.find();
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await ColectivoModel.findById(id);
  return doc ? aEntidad(doc) : null;
};

export const save = async (colectivo) => {
  if (colectivo.id === null) {
    const doc = await ColectivoModel.create(aDocumento(colectivo));
    colectivo.asignarId(doc._id.toString());
    return colectivo;
  }

  await ColectivoModel.findByIdAndUpdate(colectivo.id, aDocumento(colectivo));
  return colectivo;
};

export const _reset = async () => ColectivoModel.deleteMany({});
