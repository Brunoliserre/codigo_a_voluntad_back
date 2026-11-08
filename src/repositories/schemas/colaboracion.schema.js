import mongoose from 'mongoose';
import './proyecto.schema.js';
import './colaboradora.schema.js';
import './habilidad.schema.js';
import { EstadoColaboracion, OrigenBaja } from '../../domain/colaboracion/estado-colaboracion.js';

// Las referencias guardan ids de dominio, nunca el _id de Mongo
const colaboracionSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  proyectoId: { type: String, required: true },
  perfilId: { type: String, required: true },
  colaboradoraId: { type: String, required: true },
  // Las colaboraciones anteriores a las postulaciones se anotaban directo: se leen como ACEPTADAS
  estado: {
    type: String,
    required: true,
    enum: Object.values(EstadoColaboracion),
    default: EstadoColaboracion.ACEPTADA,
  },
  fechaPostulacion: { type: Date, default: null },
  fechaInicio: { type: Date, default: null },
  fechaFin: { type: Date, default: null },
  motivoBaja: { type: String, default: null },
  bajaPor: { type: String, enum: Object.values(OrigenBaja), default: null },
  anonima: { type: Boolean, default: false },
  // Número de lugar que ocupa dentro del cupo del perfil (solo las aceptadas de un perfil con cupo).
  // Es un detalle de persistencia para que Mongo haga cumplir el cupo: el dominio no lo conoce.
  lugar: { type: Number, default: null },
});

// Las consultas de las postulaciones: por proyecto y persona, y por perfil y estado
colaboracionSchema.index({ proyectoId: 1, colaboradoraId: 1 });
colaboracionSchema.index({ proyectoId: 1, perfilId: 1, estado: 1 });

// Dos aceptadas no pueden ocupar el mismo lugar de un perfil: así el cupo se respeta aunque dos
// aceptaciones lleguen a la vez
colaboracionSchema.index(
  { proyectoId: 1, perfilId: 1, lugar: 1 },
  {
    unique: true,
    partialFilterExpression: { estado: EstadoColaboracion.ACEPTADA, lugar: { $type: 'number' } },
  }
);

// Una persona no puede tener dos postulaciones pendientes para el mismo perfil
colaboracionSchema.index(
  { proyectoId: 1, colaboradoraId: 1, perfilId: 1 },
  { unique: true, partialFilterExpression: { estado: EstadoColaboracion.PENDIENTE } }
);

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

export const ColaboracionModel = mongoose.model(
  'Colaboracion',
  colaboracionSchema,
  'colaboraciones'
);
