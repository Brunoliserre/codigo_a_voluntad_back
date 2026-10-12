import mongoose from 'mongoose';
import { conectar } from '../config/mongo.js';
import { limpiar, seedInicial } from './index.seed.js';

await conectar();

if (process.argv.includes('--limpiar')) {
  await limpiar();
  console.log('Colecciones vaciadas');
}

await seedInicial();
console.log('Seed inicial cargada');

await mongoose.disconnect();
