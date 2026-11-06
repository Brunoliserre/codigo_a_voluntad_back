import mongoose from 'mongoose';
import './proyecto.schema.js';
import './colaboradora.schema.js';
import './habilidad.schema.js';

// Las referencias guardan ids de dominio, nunca el _id de Mongo
const colaboracionSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  proyectoId: { type: String, required: true },
  perfilId: { type: String, required: true },
  colaboradoraId: { type: String, required: true },
  fechaInicio: { type: Date, required: true },
  anonima: { type: Boolean, default: false },
});

colaboracionSchema.virtual('proyecto', {
  ref: 'Proyecto',
  localField: 'proyectoId',
  foreignField: 'id',
  justOne: true,
});

colaboracionSchema.virtual('colaboradora', {
  ref: 'Colaboradora',
  localField: 'colaboradoraId',
  foreignField: 'id',
  justOne: true,
});

export const ColaboracionModel = mongoose.model('Colaboracion', colaboracionSchema, 'colaboraciones');