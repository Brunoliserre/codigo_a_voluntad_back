import { HabilidadModel } from '../repositories/schemas/habilidad.schema.js';
import { ColaboradoraModel } from '../repositories/schemas/colaboradora.schema.js';
import { ColectivoModel } from '../repositories/schemas/colectivo.schema.js';
import { ProyectoModel } from '../repositories/schemas/proyecto.schema.js';
import { ColaboracionModel } from '../repositories/schemas/colaboracion.schema.js';
import { seedHabilidades } from './habilidad.seed.js';
import { seedColaboradoras } from './colaboradora.seed.js';
import { seedColectivos } from './colectivo.seed.js';
import { seedProyectos } from './proyecto.seed.js';

export const limpiar = async () => {
  await Promise.all([
    HabilidadModel.deleteMany({}),
    ColaboradoraModel.deleteMany({}),
    ColectivoModel.deleteMany({}),
    ProyectoModel.deleteMany({}),
    ColaboracionModel.deleteMany({}),
  ]);
};

export const seedInicial = async () => {
  const habilidades = await seedHabilidades();
  const colectivos = await seedColectivos();
  await seedProyectos(habilidades, colectivos);
  await seedColaboradoras(habilidades);
};
