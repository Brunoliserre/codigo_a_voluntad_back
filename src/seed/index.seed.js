import * as habilidadesRepo from '../repositories/habilidad.repository.js';
import * as colectivosRepo from '../repositories/colectivo.repository.js';
import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as proyectosRepo from '../repositories/proyecto.repository.js';

import { habilidadesSeed } from './habilidad.seed.js';
import { colectivosSeed } from './colectivo.seed.js';
import { colaboradorasSeed } from './colaboradora.seed.js';
import { proyectosSeed } from './proyecto.seed.js';

export const seedInicial = () => {
  habilidadesRepo.cargarDatosIniciales(habilidadesSeed);
  colectivosRepo.cargarDatosIniciales(colectivosSeed);
  colaboradorasRepo.cargarDatosIniciales(colaboradorasSeed);
  proyectosRepo.cargarDatosIniciales(proyectosSeed);

  console.log('Seed inicial cargada');
};
