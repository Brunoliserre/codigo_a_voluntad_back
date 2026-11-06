import mongoose from 'mongoose';

// Solo el tipo de medio, nunca su valor: el contacto de la colaboradora es privado
const intentoDeEnvioSchema = new mongoose.Schema(
  {
    tipoMedio: { type: String, required: true },
    estado: { type: String, required: true },
    fecha: { type: Date, required: true },
  },
  { _id: false }
);

const mensajeInternoSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  colectivoId: { type: String, required: true },
  colaboradoraId: { type: String, required: true },
  proyectoId: { type: String, required: true },
  perfilId: { type: String, default: null },
  // Id de dominio del Usuario que lo envió (null en mensajes anteriores al login)
  enviadoPorId: { type: String, default: null },
  contenido: { type: String, required: true },
  fecha: { type: Date, required: true },
  leido: { type: Boolean, default: false },
  intentosDeEnvio: { type: [intentoDeEnvioSchema], default: [] },
});

// La bandeja de una colaboradora se lista siempre por destinataria, del más nuevo al más viejo
mensajeInternoSchema.index({ colaboradoraId: 1, fecha: -1 });

export const MensajeInternoModel = mongoose.model(
  'MensajeInterno',
  mensajeInternoSchema,
  'mensajes_internos'
);
