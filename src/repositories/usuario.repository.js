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

const CLAVE_DUPLICADA = 11000;
const esEmailDuplicado = (error) =>
  error?.code === CLAVE_DUPLICADA && 'email' in (error.keyPattern ?? {});

// Upsert por id de dominio. El email tiene índice único: si otro pedido creó una cuenta con el mismo email entre
// la verificación del servicio y este guardado (dos registros simultáneos), Mongo rechaza el segundo y devuelve
// null. Así el servicio responde 409 y no un 500
export const save = async (usuario) => {
  try {
    await UsuarioModel.updateOne({ id: usuario.id }, aDocumento(usuario), {
      upsert: true,
      runValidators: true,
    });
  } catch (error) {
    if (esEmailDuplicado(error)) return null;
    throw error;
  }
  return usuario;
};

export const _reset = async () => UsuarioModel.deleteMany({});
