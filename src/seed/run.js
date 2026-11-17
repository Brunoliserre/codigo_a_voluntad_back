import mongoose from 'mongoose';
import { conectar } from '../config/mongo.js';
import * as geoRefresh from '../clients/geo.refresh.js';
import * as geoSnapshot from '../clients/geo.snapshot.js';
import { limpiar, seedInicial } from './index.seed.js';
import { SEMILLA_POR_DEFECTO, seedGrande } from './grande/index.js';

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
  console.log('Colecciones vaciadas');
}

// --grande: el seed inicial más un volumen de datos para paginar (npm run seed:grande). La semilla
// fija hace que cada corrida cargue lo mismo; SEED_SEMILLA cambia la tanda
if (process.argv.includes('--grande')) {
  const semilla = Number(process.env.SEED_SEMILLA ?? SEMILLA_POR_DEFECTO);
  const resumen = await seedGrande({ localidades: geoSnapshot.listarLocalidades(), semilla });
  console.log(`Seed grande cargada (semilla ${semilla}):`);
  console.log(JSON.stringify(resumen, null, 2));
} else {
  await seedInicial();
  console.log('Seed inicial cargada');
}

await mongoose.disconnect();
