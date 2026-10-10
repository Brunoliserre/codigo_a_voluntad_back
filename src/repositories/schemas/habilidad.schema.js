import mongoose from 'mongoose';

const habilidadSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  codigo: { type: String, required: true, unique: true },
  descripcion: { type: String, required: true },
});

export const HabilidadModel = mongoose.model('Habilidad', habilidadSchema, 'habilidades');
