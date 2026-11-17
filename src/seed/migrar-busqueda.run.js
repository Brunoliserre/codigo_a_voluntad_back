import mongoose from 'mongoose';
import { conectar } from '../config/mongo.js';
import { migrarBusquedaAPerfiles } from './migrar-busqueda.js';

// Corre con `npm run migrar:busqueda`. Ver migrar-busqueda.js
await conectar();
console.log(`Proyectos migrados: ${await migrarBusquedaAPerfiles()}`);
await mongoose.disconnect();
