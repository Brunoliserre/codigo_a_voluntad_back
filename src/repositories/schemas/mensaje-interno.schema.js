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
  colectivoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Colectivo', required: true },
  colaboradoraId: { type: mongoose.Schema.Types.ObjectId, ref: 'Colaboradora', required: true },
  proyectoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proyecto', required: true },
  perfilId: { type: mongoose.Schema.Types.ObjectId, default: null },
  // Id de dominio del Usuario (UUID), no un ObjectId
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
