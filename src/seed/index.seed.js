import { HabilidadModel } from '../repositories/schemas/habilidad.schema.js';
import { ColaboradoraModel } from '../repositories/schemas/colaboradora.schema.js';
import { ColectivoModel } from '../repositories/schemas/colectivo.schema.js';
import { seedHabilidades } from './habilidad.seed.js';
import { seedColaboradoras } from './colaboradora.seed.js';
import { seedColectivos } from './colectivo.seed.js';

const limpiar = async () => {
  await Promise.all([
    HabilidadModel.deleteMany({}),
    ColaboradoraModel.deleteMany({}),
    ColectivoModel.deleteMany({}),
  ]);
};

export const seedInicial = async () => {
  await limpiar();

  const habilidades = await seedHabilidades();
  await seedColectivos();
  await seedColaboradoras(habilidades);
  console.log('Seed inicial cargada');
};
