import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';

const POBLAR = ['perfiles.habilidadesRequeridasIds', 'perfiles.habilidadesOpcionalesIds'];

export const findAll = async () => {
  const docs = await ProyectoModel.find().populate(POBLAR);
  return docs.map(aEntidad);
};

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
    new: true,
  });

  // los perfiles y logros nuevos reciben su id recién al guardarse
  doc.perfiles.forEach((p, i) => proyecto.perfiles[i].asignarId(p._id.toString()));
  doc.logros.forEach((l, i) => proyecto.logros[i].asignarId(l._id.toString()));

  return proyecto;
};

export const _reset = async () => ProyectoModel.deleteMany({});
