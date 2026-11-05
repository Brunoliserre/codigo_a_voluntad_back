import mongoose from 'mongoose';

const habilidadSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  titulo: { type: String, required: true },
  codigo: { type: String, required: true, unique: true },
  descripcion: { type: String, required: true },
});

export const HabilidadModel = mongoose.model('Habilidad', habilidadSchema, 'habilidades');
