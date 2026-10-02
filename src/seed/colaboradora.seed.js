import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { habilidadesSeed } from './habilidad.seed.js';

export const colaboradorasSeed = [
  new Colaboradora({
    id: 1,
    nickname: 'devAnonima',
    datoContacto: 'dev@mail.com',
    habilidades: [habilidadesSeed[0]],
  }),
  new Colaboradora({
    id: 2,
    nickname: 'devSinMatch',
    datoContacto: 'devsinmatch@mail.com',
    habilidades: [habilidadesSeed[1]],
  }),
];
