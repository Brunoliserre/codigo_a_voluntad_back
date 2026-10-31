import { HabilidadModel } from "./schemas/habilidad.schema.js";
import { aDocumento, aEntidad } from "./mappers/habilidad.mapper.js";

export const findAll = async () => {
  const docs = await HabilidadModel.find()
  return docs.map(aEntidad)
};

export const findById = async (id) => {
  const doc = await HabilidadModel.findById(id)
  return doc ? aEntidad(doc) : null
}


export const findByIds = async (ids) => {
  const docs = await HabilidadModel.find({ _id: { $in: ids } });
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

export const save = async (habilidad) => {
  if (habilidad.id === null) {
    const doc = await HabilidadModel.create(aDocumento(habilidad));
    habilidad.asignarId(doc._id.toString());
    return habilidad;
  }

  await HabilidadModel.findByIdAndUpdate(habilidad.id, aDocumento(habilidad));
  return habilidad;
};

export const _reset = async () => HabilidadModel.deleteMany({});