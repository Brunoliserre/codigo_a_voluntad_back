import { conectar, desconectar } from '../config/mongo.js';
import * as geoSnapshot from '../clients/geo.snapshot.js';
import { ServicioExternoError } from '../errors/ServicioExternoError.js';
import { SnapshotInvalidoError } from '../errors/SnapshotInvalidoError.js';

await conectar();

try {
  const { cantidad, tomadoEn } = await geoSnapshot.tomar();
  console.log(`Snapshot tomado: ${cantidad} localidades (${tomadoEn.toISOString()})`);
} catch (error) {
  if (error instanceof ServicioExternoError) {
    console.error('No se pudo contactar a la API de Geo. Reintentá en unos minutos.');
  } else if (error instanceof SnapshotInvalidoError) {
    console.error('Geo respondió, pero el árbol no se pudo interpretar.');
  } else {
    throw error;
  }
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await desconectar();
}
