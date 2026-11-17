import { ColectivoModel } from './schemas/colectivo.schema.js';
import { aDocumento, aEntidad } from './mappers/colectivo.mapper.js';
import { paginar, sentidoDe } from './paginacion.js';
import { contieneTexto } from './texto.js';

const filtroDe = ({ q } = {}) => (q ? contieneTexto(['nombre'], q) : {});

// Con q, solo los que tienen ese texto en el nombre. Con limite devuelve solo esa página
export const findAll = async ({ pagina = 1, limite, orden, ...filtros } = {}) => {
  const consulta = paginar(ColectivoModel.find(filtroDe(filtros)).sort({ _id: sentidoDe(orden) }), {
    pagina,
    limite,
  });
  return (await consulta).map(aEntidad);
};

// Cuántos colectivos cumplen el filtro en total, sin paginar
export const count = async (filtros = {}) => ColectivoModel.countDocuments(filtroDe(filtros));

// Los ids de los colectivos que actúan en una provincia: los de esa provincia y los de alcance
// nacional (sin provincia), que actúan en todas. Solo mira los ids guardados: no necesita el snapshot
// de Geo. `null` en $in también encuentra los documentos sin ubicación.
export const findIdsByProvincia = async (provinciaId) =>
  ColectivoModel.distinct('id', { 'ubicacion.provinciaId': { $in: [null, provinciaId] } });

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

// Lo usa el registro para no dejar un perfil sin cuenta si falla la creación de la cuenta
export const deleteById = async (id) => {
  await ColectivoModel.deleteOne({ id });
};

export const _reset = async () => ColectivoModel.deleteMany({});
