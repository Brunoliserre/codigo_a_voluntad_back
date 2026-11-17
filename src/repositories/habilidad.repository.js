import { HabilidadModel } from './schemas/habilidad.schema.js';
import { aDocumento, aEntidad } from './mappers/habilidad.mapper.js';

export const findAll = async () => {
  const docs = await HabilidadModel.find();
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await HabilidadModel.findOne({ id });
  return doc ? aEntidad(doc) : null;
};

export const findByIds = async (ids) => {
  const docs = await HabilidadModel.find({ id: { $in: ids } });
  return docs.map(aEntidad);
};

export const findByCodigos = async (codigos) => {
  const docs = await HabilidadModel.find({ codigo: { $in: codigos } });
  return docs.map(aEntidad);
};

export const findByCodigo = async (codigo) => {
  const doc = await HabilidadModel.findOne({ codigo });
  return doc ? aEntidad(doc) : null;
};

// Las que chocan con un título: tienen ese código o un título que, normalizado igual que el código
// (sin distinguir mayúsculas y con cualquier cantidad de espacios entre palabras), coincide con él
const ESPECIALES = /[.*+?^${}()|[\]\\]/g;
const tituloNormalizado = (titulo) => ({
  $regex: `^\\s*${titulo
    .trim()
    .split(/\s+/)
    .map((palabra) => palabra.replace(ESPECIALES, '\\$&'))
    .join('\\s+')}\\s*$`,
  $options: 'i',
});

export const findByCodigoOTitulo = async (codigo, titulo) => {
  const docs = await HabilidadModel.find({
    $or: [{ codigo }, { titulo: tituloNormalizado(titulo) }],
  });
  return docs.map(aEntidad);
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (habilidad) => {
  await HabilidadModel.updateOne({ id: habilidad.id }, aDocumento(habilidad), {
    upsert: true,
    runValidators: true,
  });
  return habilidad;
};

export const _reset = async () => HabilidadModel.deleteMany({});
