import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';

const POBLAR = ['perfiles.habilidadesRequeridas', 'perfiles.habilidadesOpcionales'];

// Con habilidadIds se quedan solo los que requieren al menos una de esas habilidades en algún perfil.
const filtroDe = ({ habilidadIds, estado } = {}) => {
  const filtro = {};
  if (habilidadIds) filtro['perfiles.habilidadesRequeridasIds'] = { $in: habilidadIds };
  if (estado) filtro.estado = estado;
  return filtro;
};

// Con limite devuelve solo esa página. Se ordena por _id (orden de alta, interno de Mongo) para que
// las páginas no se mezclen: nunca sale de esta capa.
export const findAll = async ({ habilidadIds, estado, pagina = 1, limite } = {}) => {
  let consulta = ProyectoModel.find(filtroDe({ habilidadIds, estado })).sort({ _id: 1 });
  if (limite) consulta = consulta.skip((pagina - 1) * limite).limit(limite);

  const docs = await consulta.populate(POBLAR);
  return docs.map(aEntidad);
};

// Cuántos proyectos cumplen el filtro en total, sin paginar
export const count = async ({ habilidadIds, estado } = {}) =>
  ProyectoModel.countDocuments(filtroDe({ habilidadIds, estado }));

export const findById = async (id) => {
  const doc = await ProyectoModel.findOne({ id }).populate(POBLAR);
  return doc ? aEntidad(doc) : null;
};

export const findByColectivoId = async (colectivoId) => {
  const docs = await ProyectoModel.find({ colectivoId }).populate(POBLAR);
  return docs.map(aEntidad);
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (proyecto) => {
  await ProyectoModel.updateOne({ id: proyecto.id }, aDocumento(proyecto), {
    upsert: true,
    runValidators: true,
  });
  return proyecto;
};

export const _reset = async () => ProyectoModel.deleteMany({});
