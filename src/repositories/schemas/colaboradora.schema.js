import mongoose from 'mongoose';
import './habilidad.schema.js';

const medioDeContactoSchema = new mongoose.Schema(
  { tipo: { type: String, required: true }, valor: { type: String, required: true } },
  { _id: false }
);

const pronombreSchema = new mongoose.Schema(
  {
    pronombre: { type: String, required: false },
    otroPronombre: { type: String, required: false },
  },
  { _id: false }
);

const colaboradoraSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  nombre: { type: String, default: null },
  apellido: { type: String, default: null },
  nickname: { type: String, default: null },
  cuentaGithub: { type: String, default: null },
  cuentaGitlab: { type: String, default: null },
  presentacion: { type: String, default: null },
  mediosDeContacto: { type: [medioDeContactoSchema], default: [] },
  pronombres: { type: [pronombreSchema], default: [] },
  aceptaMensajesInternos: { type: Boolean, default: false },
  aceptaNotificacionesExternas: { type: Boolean, default: false },
  medioPreferido: { type: String, default: null },
  habilidadIds: { type: [String], default: [] },
});

// populate une por el id de dominio (foreignField), no por el _id de Mongo
colaboradoraSchema.virtual('habilidades', {
  ref: 'Habilidad',
  localField: 'habilidadIds',
  foreignField: 'id',
});

export const ColaboradoraModel = mongoose.model('Colaboradora', colaboradoraSchema);
