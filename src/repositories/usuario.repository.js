import { UsuarioModel } from './schemas/usuario.schema.js';
import { aDocumento, aEntidad } from './mappers/usuario.mapper.js';

export const findById = async (id) => {
  const doc = await UsuarioModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

export const findByEmail = async (email) => {
  const doc = await UsuarioModel.findOne({ email });
  return doc ? aEntidad(doc) : null;
};

export const findByColectivoId = async (colectivoId) => {
  const docs = await UsuarioModel.find({ colectivoId }).sort({ fechaAlta: 1 });
  return docs.map(aEntidad);
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (usuario) => {
  await UsuarioModel.updateOne({ id: usuario.id }, aDocumento(usuario), {
    upsert: true,
    runValidators: true,
  });
  return usuario;
};

export const _reset = async () => UsuarioModel.deleteMany({});
