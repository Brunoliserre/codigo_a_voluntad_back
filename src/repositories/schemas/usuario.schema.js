import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  // Se guarda normalizado (trim + minúsculas): el índice único evita dos cuentas con el mismo email
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  rol: { type: String, required: true },
  colectivoId: { type: String, default: null },
  colaboradoraId: { type: String, default: null },
  fechaAlta: { type: Date, required: true },
});

// Para listar los usuarios de un colectivo
usuarioSchema.index({ colectivoId: 1 });

export const UsuarioModel = mongoose.model('Usuario', usuarioSchema, 'usuarios');
