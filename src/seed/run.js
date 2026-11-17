import mongoose from 'mongoose';
import { conectar } from '../config/mongo.js';
import * as geoRefresh from '../clients/geo.refresh.js';
import * as geoSnapshot from '../clients/geo.snapshot.js';
import { limpiar, seedInicial } from './index.seed.js';
import { HabilidadModel } from '../repositories/schemas/habilidad.schema.js';

await conectar();

// Los colectivos con localidad necesitan el snapshot de Geo. Sin cron: el seed es un proceso corto.
try {
  await geoRefresh.refrescar();
} catch (error) {
  console.warn(`No se pudo traer el snapshot de Geo: ${error.message}`);
  if (!(await geoSnapshot.cargarRespaldo())) {
    console.error('No hay snapshot de Geo ni respaldo: el seed no puede resolver localidades.');
    await mongoose.disconnect();
    process.exit(1);
  }
}

if (process.argv.includes('--limpiar')) {
  await limpiar();
  // Con las colecciones vacías se pueden crear los índices nuevos (p. ej. tituloNormalizado unique),
  // que fallan al arrancar si quedan documentos viejos sin ese campo
  await HabilidadModel.syncIndexes();
  console.log('Colecciones vaciadas');
}

await seedInicial();
console.log('Seed inicial cargada');

await mongoose.disconnect();
