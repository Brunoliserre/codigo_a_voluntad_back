import { ColaboradoraModel } from './schemas/colaboradora.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboradora.mapper.js';
import { aEntidad as habilidadAEntidad } from './mappers/habilidad.mapper.js';

const construir = (doc) => aEntidad(doc, doc.habilidadIds.map(habilidadAEntidad));

export const findAll = async () => {
  const docs = await ColaboradoraModel.find().populate('habilidadIds');
  return docs.map(construir);
};

export const findById = async (id) => {
  const doc = await ColaboradoraModel.findById(id).populate('habilidadIds');
  return doc ? construir(doc) : null;
};

export const save = async (colaboradora) => {
  if (colaboradora.id === null) {
    const doc = await ColaboradoraModel.create(aDocumento(colaboradora));
    colaboradora.asignarId(doc._id.toString());
    return colaboradora;
  }

  await ColaboradoraModel.findByIdAndUpdate(colaboradora.id, aDocumento(colaboradora));
  return colaboradora;
};

export const _reset = async () => ColaboradoraModel.deleteMany({});
