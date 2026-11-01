import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';

const POBLAR = ['perfiles.habilidadesRequeridasIds', 'perfiles.habilidadesOpcionalesIds'];

// Con habilidadIds se quedan solo los que requieren al menos una de esas habilidades en algún perfil.
const filtroDe = ({ habilidadIds, estado } = {}) => {
  const filtro = {};
  if (habilidadIds) filtro['perfiles.habilidadesRequeridasIds'] = { $in: habilidadIds };
  if (estado) filtro.estado = estado;
  return filtro;
};

// Con limite devuelve solo esa página; se ordena por id para que las páginas no se mezclen.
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
  const doc = await ProyectoModel.findById(id).populate(POBLAR);
  return doc ? aEntidad(doc) : null;
};

export const findByColectivoId = async (colectivoId) => {
  const docs = await ProyectoModel.find({ colectivoId }).populate(POBLAR);
  return docs.map(aEntidad);
};

export const save = async (proyecto) => {
  if (proyecto.id === null) {
    const doc = await ProyectoModel.create(aDocumento(proyecto));

    proyecto.asignarId(doc._id.toString());
    doc.perfiles.forEach((p, i) => proyecto.perfiles[i].asignarId(p._id.toString()));
    doc.logros.forEach((l, i) => proyecto.logros[i].asignarId(l._id.toString()));

    return proyecto;
  }

  const doc = await ProyectoModel.findByIdAndUpdate(proyecto.id, aDocumento(proyecto), {
    returnDocument: 'after',
  });

  // los perfiles y logros nuevos reciben su id recién al guardarse
  doc.perfiles.forEach((p, i) => proyecto.perfiles[i].asignarId(p._id.toString()));
  doc.logros.forEach((l, i) => proyecto.logros[i].asignarId(l._id.toString()));

  return proyecto;
};

export const _reset = async () => ProyectoModel.deleteMany({});
