import { seedHabilidades } from './habilidad.seed.js';

export const seedInicial = async () => {
  await seedHabilidades();
  // TODO: migrar el resto de las seeds a MongoDB (colectivos, proyectos, colaboradoras)
  console.log('Seed inicial cargada');
};