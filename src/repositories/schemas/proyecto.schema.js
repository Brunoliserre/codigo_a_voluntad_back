import mongoose from 'mongoose';

const compromisoSchema = new mongoose.Schema(
  {
    unidad: { type: String, required: true },
    cantidad: { type: Number, required: true },
  },
  { _id: false }
);

const perfilSchema = new mongoose.Schema({
  descripcion: { type: String, required: true },
  compromiso: { type: compromisoSchema, required: true },
  modalidades: { type: [String], default: [] },
  habilidadesRequeridasIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Habilidad' }],
  habilidadesOpcionalesIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Habilidad' }],
});

const logroSchema = new mongoose.Schema({
  descripcion: { type: String, required: true },
  porcentajeConcrecion: { type: Number, required: true },
  fecha: { type: Date, required: true },
});

const proyectoSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  descripcion: { type: String, required: true },
  estado: { type: String, required: true },
  colectivoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Colectivo', required: true },
  enlaceSistema: { type: String, default: null },
  enlaceCodigoFuente: { type: String, default: null },
  perfiles: { type: [perfilSchema], default: [] },
  logros: { type: [logroSchema], default: [] },
});

export const ProyectoModel = mongoose.model('Proyecto', proyectoSchema, 'proyectos');