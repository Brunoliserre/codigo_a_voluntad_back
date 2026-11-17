import { MensajeInternoModel } from './schemas/mensaje-interno.schema.js';
import { aDocumento, aEntidad } from './mappers/mensaje-interno.mapper.js';
import { paginar, sentidoDe } from './paginacion.js';

export const findById = async (id) => {
  const doc = await MensajeInternoModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

const filtroDe = (colaboradoraId, { leido } = {}) => {
  const filtro = { colaboradoraId };
  if (leido !== undefined) filtro.leido = leido;
  return filtro;
};

// `leido` es opcional: si no se indica, devuelve la bandeja completa. Se ordena por fecha según
// `orden` (por defecto el más reciente primero) y, con limite, devuelve solo esa página
export const findByColaboradoraId = async (
  colaboradoraId,
  { leido, pagina = 1, limite, orden } = {}
) => {
  const sentido = sentidoDe(orden);
  const consulta = paginar(
    MensajeInternoModel.find(filtroDe(colaboradoraId, { leido })).sort({
      fecha: sentido,
      _id: sentido,
    }),
    { pagina, limite }
  );
  return (await consulta).map(aEntidad);
};

// Cuántos mensajes de la bandeja cumplen el filtro en total, sin paginar ni traer documentos
export const countByColaboradoraId = (colaboradoraId, filtros = {}) =>
  MensajeInternoModel.countDocuments(filtroDe(colaboradoraId, filtros));

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (mensaje) => {
  await MensajeInternoModel.updateOne({ id: mensaje.id }, aDocumento(mensaje), {
    upsert: true,
    runValidators: true,
  });
  return mensaje;
};

export const _reset = async () => MensajeInternoModel.deleteMany({});
