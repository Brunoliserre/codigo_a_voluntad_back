import { ColaboradoraModel } from './schemas/colaboradora.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboradora.mapper.js';
import { aEntidadesEnOrden as habilidadesAEntidades } from './mappers/habilidad.mapper.js';
import { paginar, sentidoDe } from './paginacion.js';
import { contieneTexto } from './texto.js';

const construir = (doc) => aEntidad(doc, habilidadesAEntidades(doc.habilidadIds, doc.habilidades));

// Con habilidadIds se quedan solo las que tienen al menos una de esas habilidades. Con q, las que
// tienen ese texto en el nickname, el nombre, el apellido o la presentación. Con aceptaMensajes, las
// que aceptan (true) o no (false) mensajes internos
const filtroDe = ({ q, habilidadIds, aceptaMensajes } = {}) => {
  const condiciones = [];
  if (q) condiciones.push(contieneTexto(['nickname', 'nombre', 'apellido', 'presentacion'], q));
  if (habilidadIds) condiciones.push({ habilidadIds: { $in: habilidadIds } });
  if (aceptaMensajes !== undefined) condiciones.push({ aceptaMensajesInternos: aceptaMensajes });
  return condiciones.length > 0 ? { $and: condiciones } : {};
};

// Con limite devuelve solo esa página. Se ordena por _id según `orden` (ver paginacion.js).
export const findAll = async ({ pagina = 1, limite, orden, ...filtros } = {}) => {
  const consulta = paginar(
    ColaboradoraModel.find(filtroDe(filtros)).sort({ _id: sentidoDe(orden) }),
    { pagina, limite }
  );

  const docs = await consulta.populate('habilidades');
  return docs.map(construir);
};

// Cuántas colaboradoras cumplen el filtro en total, sin paginar
export const count = async (filtros = {}) => ColaboradoraModel.countDocuments(filtroDe(filtros));

export const findById = async (id) => {
  const doc = await ColaboradoraModel.findOne({ id }).populate('habilidades');
  return doc ? construir(doc) : null;
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (colaboradora) => {
  await ColaboradoraModel.updateOne({ id: colaboradora.id }, aDocumento(colaboradora), {
    upsert: true,
    runValidators: true,
  });
  return colaboradora;
};

// Lo usa el registro para no dejar un perfil sin cuenta si falla la creación de la cuenta
export const deleteById = async (id) => {
  await ColaboradoraModel.deleteOne({ id });
};

export const _reset = async () => ColaboradoraModel.deleteMany({});
