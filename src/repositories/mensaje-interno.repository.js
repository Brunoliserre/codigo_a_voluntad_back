import { MensajeInternoModel } from './schemas/mensaje-interno.schema.js';
import { aDocumento, aEntidad } from './mappers/mensaje-interno.mapper.js';

export const findById = async (id) => {
  const doc = await MensajeInternoModel.findById(id);
  return doc ? aEntidad(doc) : null;
};

// `leido` es opcional: si no se indica, devuelve la bandeja completa
export const findByColaboradoraId = async (colaboradoraId, { leido } = {}) => {
  const filtro = { colaboradoraId };
  if (leido !== undefined) filtro.leido = leido;

  const docs = await MensajeInternoModel.find(filtro).sort({ fecha: -1 });
  return docs.map(aEntidad);
};

export const save = async (mensaje) => {
  if (mensaje.id === null) {
    const doc = await MensajeInternoModel.create(aDocumento(mensaje));
    mensaje.asignarId(doc._id.toString());
    return mensaje;
  }

  await MensajeInternoModel.findByIdAndUpdate(mensaje.id, aDocumento(mensaje));
  return mensaje;
};

export const _reset = async () => MensajeInternoModel.deleteMany({});
