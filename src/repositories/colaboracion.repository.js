import { ColaboracionModel } from './schemas/colaboracion.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboracion.mapper.js';

const POBLAR = [
  {
    path: 'proyectoId',
    populate: ['perfiles.habilidadesRequeridasIds', 'perfiles.habilidadesOpcionalesIds'],
  },
  { path: 'colaboradoraId', populate: 'habilidadIds' },
];

export const findAll = async () => {
  const docs = await ColaboracionModel.find().populate(POBLAR);
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await ColaboracionModel.findById(id).populate(POBLAR);
  return doc ? aEntidad(doc) : null;
};

export const findByProyectoId = async (proyectoId) => {
  const docs = await ColaboracionModel.find({ proyectoId }).populate(POBLAR);
  return docs.map(aEntidad);
};

export const findByColaboradora = async (colaboradoraId) => {
  const docs = await ColaboracionModel.find({ colaboradoraId }).populate(POBLAR);
  return docs.map(aEntidad);
};

export const existsByPerfil = async (proyectoId, perfilId) =>
  (await ColaboracionModel.exists({ proyectoId, perfilId })) !== null;

export const save = async (colaboracion) => {
  if (colaboracion.id === null) {
    const doc = await ColaboracionModel.create(aDocumento(colaboracion));
    colaboracion.asignarId(doc._id.toString());
    return colaboracion;
  }

  await ColaboracionModel.findByIdAndUpdate(colaboracion.id, aDocumento(colaboracion));
  return colaboracion;
};

export const _reset = async () => ColaboracionModel.deleteMany({});
