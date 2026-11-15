import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod = null;

export const iniciarMongo = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  // Los índices únicos se crean en segundo plano: se espera a que existan antes de probar
  await Promise.all(Object.values(mongoose.models).map((modelo) => modelo.init()));
};

export const limpiarColecciones = async () => {
  const colecciones = Object.values(mongoose.connection.collections);
  await Promise.all(colecciones.map((coleccion) => coleccion.deleteMany({})));
};

export const cerrarMongo = async () => {
  await mongoose.disconnect();
  await mongod.stop();
};
