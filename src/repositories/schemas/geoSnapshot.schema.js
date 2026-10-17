import mongoose from 'mongoose';

const geoSnapshotSchema = new mongoose.Schema({
  clave: { type: String, required: true, unique: true, default: 'geo' },
  datos: { type: Buffer, required: true },
  cantidadLocalidades: { type: Number, required: true },
  tomadoEn: { type: Date, required: true },
});

export const GeoSnapshotModel = mongoose.model('GeoSnapshot', geoSnapshotSchema, 'geosnapshots');
