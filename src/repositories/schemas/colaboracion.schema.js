import mongoose from 'mongoose';
import './proyecto.schema.js';
import './colaboradora.schema.js';
import './habilidad.schema.js';

const colaboracionSchema = new mongoose.Schema({
  proyectoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proyecto', required: true },
  perfilId: { type: mongoose.Schema.Types.ObjectId, required: true },
  colaboradoraId: { type: mongoose.Schema.Types.ObjectId, ref: 'Colaboradora', required: true },
  fechaInicio: { type: Date, required: true },
  anonima: { type: Boolean, default: false },
});

export const ColaboracionModel = mongoose.model('Colaboracion', colaboracionSchema, 'colaboraciones');