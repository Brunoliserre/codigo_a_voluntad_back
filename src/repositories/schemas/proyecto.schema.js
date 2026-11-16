import mongoose from 'mongoose';
import './habilidad.schema.js';

const compromisoSchema = new mongoose.Schema(
  {
    unidad: { type: String, required: true },
    cantidad: { type: Number, required: true },
  },
  { _id: false }
);

// Perfiles y logros llevan su propio id de dominio, sin _id de Mongo
const perfilSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    descripcion: { type: String, required: true },
    compromiso: { type: compromisoSchema, required: true },
    modalidades: { type: [String], default: [] },
    habilidadesRequeridasIds: { type: [String], default: [] },
    habilidadesOpcionalesIds: { type: [String], default: [] },
    cupo: { type: Number, default: null },
    busquedaAbierta: { type: Boolean, default: true },
    busquedaHasta: { type: Date, default: null },
  },
  { _id: false }
);

perfilSchema.virtual('habilidadesRequeridas', {
  ref: 'Habilidad',
  localField: 'habilidadesRequeridasIds',
  foreignField: 'id',
});

perfilSchema.virtual('habilidadesOpcionales', {
  ref: 'Habilidad',
  localField: 'habilidadesOpcionalesIds',
  foreignField: 'id',
});

const logroSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    descripcion: { type: String, required: true },
    porcentajeConcrecion: { type: Number, required: true },
    fecha: { type: Date, required: true },
  },
  { _id: false }
);

const proyectoSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  titulo: { type: String, required: true },
  descripcion: { type: String, required: true },
  estado: { type: String, required: true },
  colectivoId: { type: String, required: true },
  enlaceSistema: { type: String, default: null },
  enlaceCodigoFuente: { type: String, default: null },
  perfiles: { type: [perfilSchema], default: [] },
  logros: { type: [logroSchema], default: [] },
  version: { type: Number, default: 0 },
});

export const ProyectoModel = mongoose.model('Proyecto', proyectoSchema, 'proyectos');
