import { ColaboracionModel } from './schemas/colaboracion.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboracion.mapper.js';

const POBLAR = [
  {
    path: 'proyecto',
    populate: ['perfiles.habilidadesRequeridas', 'perfiles.habilidadesOpcionales'],
  },
  { path: 'colaboradora', populate: 'habilidades' },
];

export const findAll = async () => {
  const docs = await ColaboracionModel.find().populate(POBLAR);
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await ColaboracionModel.findOne({ id }).populate(POBLAR);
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

export const findByProyectoYColaboradora = async (proyectoId, colaboradoraId) => {
  const docs = await ColaboracionModel.find({ proyectoId, colaboradoraId }).populate(POBLAR);
  return docs.map(aEntidad);
};

export const contarAceptadasPorPerfil = (proyectoId, perfilId) =>
  ColaboracionModel.countDocuments({ proyectoId, perfilId, estado: 'ACEPTADA' });

export const existsByPerfil = async (proyectoId, perfilId) =>
  (await ColaboracionModel.exists({ proyectoId, perfilId })) !== null;

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (colaboracion) => {
  await ColaboracionModel.updateOne({ id: colaboracion.id }, aDocumento(colaboracion), {
    upsert: true,
    runValidators: true,
  });
  return colaboracion;
};

// Guarda varias colaboraciones en un solo pedido a Mongo (un único viaje, en orden)
export const saveAll = async (colaboraciones) => {
  if (colaboraciones.length === 0) return colaboraciones;
  await ColaboracionModel.bulkWrite(
    colaboraciones.map((c) => ({
      updateOne: { filter: { id: c.id }, update: aDocumento(c), upsert: true },
    }))
  );
  return colaboraciones;
};

export const _reset = async () => ColaboracionModel.deleteMany({});
