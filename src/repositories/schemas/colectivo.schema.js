import mongoose from 'mongoose';

// Solo los ids: los nombres de provincia, municipio y localidad salen del snapshot de Geo
const ubicacionSchema = new mongoose.Schema(
  {
    provinciaId: { type: String, default: null },
    municipioId: { type: String, default: null },
    localidadId: { type: String, default: null },
  },
  { _id: false }
);

const colectivoSchema = new mongoose.Schema({
  // Id de dominio: lo genera la entidad. El _id queda como detalle interno de Mongo
  id: { type: String, required: true, unique: true },
  nombre: { type: String, required: true },
  descripcion: { type: String, required: true },
  tipoColectivo: { type: String, required: true },
  ubicacion: { type: ubicacionSchema, default: null },
});

export const ColectivoModel = mongoose.model('Colectivo', colectivoSchema, 'colectivos');
