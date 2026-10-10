import mongoose from 'mongoose';

const ubicacionSchema = new mongoose.Schema(
  {
    provinciaId: { type: String, default: null },
    provinciaNombre: { type: String, default: null },
    localidadId: { type: String, default: null },
    localidadNombre: { type: String, default: null },
    municipioId: { type: String, default: null },
    municipioNombre: { type: String, default: null },
  },
  { _id: false }
);

const colectivoSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  descripcion: { type: String, required: true },
  tipoColectivo: { type: String, required: true },
  ubicacion: { type: ubicacionSchema, default: null },
});

export const ColectivoModel = mongoose.model('Colectivo', colectivoSchema, 'colectivos');