import { MensajeInternoModel } from './schemas/mensaje-interno.schema.js';
import { aDocumento, aEntidad } from './mappers/mensaje-interno.mapper.js';

export const findById = async (id) => {
  const doc = await MensajeInternoModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

// `leido` es opcional: si no se indica, devuelve la bandeja completa
export const findByColaboradoraId = async (colaboradoraId, { leido } = {}) => {
  const filtro = { colaboradoraId };
  if (leido !== undefined) filtro.leido = leido;

  const docs = await MensajeInternoModel.find(filtro).sort({ fecha: -1 });
  return docs.map(aEntidad);
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (mensaje) => {
  await MensajeInternoModel.updateOne({ id: mensaje.id }, aDocumento(mensaje), {
    upsert: true,
    runValidators: true,
  });
  return mensaje;
};

export const _reset = async () => MensajeInternoModel.deleteMany({});
