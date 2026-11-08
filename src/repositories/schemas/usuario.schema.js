import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  rol: { type: String, required: true },
  colectivoId: { type: String, default: null },
  colaboradoraId: { type: String, default: null },
  fechaAlta: { type: Date, required: true },
});

usuarioSchema.index({ colectivoId: 1 });

export const UsuarioModel = mongoose.model('Usuario', usuarioSchema, 'usuarios');
