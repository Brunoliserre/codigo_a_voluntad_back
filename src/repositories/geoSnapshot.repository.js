import { GeoSnapshotModel } from './schemas/geoSnapshot.schema.js';

const CLAVE = 'geo';

export const guardar = ({ datos, tomadoEn }) =>
  GeoSnapshotModel.findOneAndUpdate(
    { clave: CLAVE },
    { clave: CLAVE, datos, tomadoEn },
    { upsert: true, returnDocument: 'after' }
  );

export const obtener = () => GeoSnapshotModel.findOne({ clave: CLAVE });
