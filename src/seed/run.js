import mongoose from 'mongoose';
import { conectar } from '../config/mongo.js';
import * as geoRefresh from '../clients/geo.refresh.js';
import * as geoSnapshot from '../clients/geo.snapshot.js';
import { limpiar, seedInicial } from './index.seed.js';
import { HabilidadModel } from '../repositories/schemas/habilidad.schema.js';
import { SEMILLA_POR_DEFECTO, seedGrande } from './grande/index.js';

const limpia = process.argv.includes('--limpiar');
const grande = process.argv.includes('--grande');

// Vaciar la base o cargar 185 cuentas con la contraseña pública de demo no se hace en producción por
// accidente: hay que pedirlo con SEED_PERMITIR_PRODUCCION=1. npm run seed (sin flags) sigue igual
if (
  process.env.NODE_ENV === 'production' &&
  (limpia || grande) &&
  process.env.SEED_PERMITIR_PRODUCCION !== '1'
) {
  console.error(
    'NODE_ENV=production: seed:reset y seed:grande borran la base. Si de verdad es lo que querés, ' +
      'corré de nuevo con SEED_PERMITIR_PRODUCCION=1.'
  );
  process.exit(1);
}

// SEED_SEMILLA vacía o sin definir toma la de por defecto; cualquier otra cosa tiene que ser un
// entero de 32 bits sin signo (el generador no distingue más). Se revisa antes de conectarse
const textoSemilla = process.env.SEED_SEMILLA?.trim();
const semilla = textoSemilla ? Number(textoSemilla) : SEMILLA_POR_DEFECTO;
if (grande && !(Number.isInteger(semilla) && semilla >= 0 && semilla <= 0xffffffff)) {
  console.error(`SEED_SEMILLA tiene que ser un entero entre 0 y 4294967295, no «${textoSemilla}»`);
  process.exit(1);
}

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

try {
  if (limpia) {
    await limpiar();
    // Con las colecciones vacías se pueden crear los índices nuevos (p. ej. tituloNormalizado
    // unique), que fallan al arrancar si quedan documentos viejos sin ese campo
    await HabilidadModel.syncIndexes();
    console.log('Colecciones vaciadas');
  }

  // --grande: el seed inicial más un volumen de datos para paginar (npm run seed:grande). La
  // semilla fija hace que cada corrida cargue lo mismo; SEED_SEMILLA cambia la tanda
  if (grande) {
    const resumen = await seedGrande({ localidades: geoSnapshot.listarLocalidades(), semilla });
    console.log(`Seed grande cargada (semilla ${semilla}):`);
    console.log(JSON.stringify(resumen, null, 2));
  } else {
    await seedInicial();
    console.log('Seed inicial cargada');
  }
} catch (error) {
  console.error(error);
  console.error(
    limpia
      ? 'La seed falló a mitad de camino y la base quedó a medio cargar: corregí el error y volvé a correrla.'
      : 'La seed falló a mitad de camino.'
  );
  process.exitCode = 1;
}

await mongoose.disconnect();
