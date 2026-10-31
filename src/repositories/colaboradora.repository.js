import { ColaboradoraModel } from './schemas/colaboradora.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboradora.mapper.js';
import { aEntidad as habilidadAEntidad } from './mappers/habilidad.mapper.js';

const construir = (doc) => aEntidad(doc, doc.habilidadIds.map(habilidadAEntidad));

// Con habilidadIds se quedan solo las que tienen al menos una de esas habilidades.
const filtroDe = ({ habilidadIds } = {}) =>
  habilidadIds ? { habilidadIds: { $in: habilidadIds } } : {};

// Con limite devuelve solo esa página; se ordena por id para que las páginas no se mezclen.
export const findAll = async ({ habilidadIds, pagina = 1, limite } = {}) => {
  let consulta = ColaboradoraModel.find(filtroDe({ habilidadIds })).sort({ _id: 1 });
  if (limite) consulta = consulta.skip((pagina - 1) * limite).limit(limite);

  const docs = await consulta.populate('habilidadIds');
  return docs.map(construir);
};

// Cuántas colaboradoras cumplen el filtro en total, sin paginar
export const count = async ({ habilidadIds } = {}) =>
  ColaboradoraModel.countDocuments(filtroDe({ habilidadIds }));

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
