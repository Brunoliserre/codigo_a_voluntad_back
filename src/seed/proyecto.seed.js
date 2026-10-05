import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { Estado } from '../domain/proyecto/estado.js';
import { habilidadesSeed } from './habilidad.seed.js';
import { colectivosSeed } from './colectivo.seed.js';

export const proyectosSeed = [
  new Proyecto({
    id: 1,
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para la ONG',
    compromiso: new Compromiso({ unidad: 'HORAS_SEMANALES', cantidad: 5 }),
    modalidades: ['GRATUITA'],
    habilidades: [habilidadesSeed[0]],
    colectivoId: colectivosSeed[0].id,
  }),
  new Proyecto({
    id: 2,
    titulo: 'Sistema de turnos (finalizado)',
    descripcion: 'Proyecto ya cerrado, usado para demostrar la validación de cierre',
    compromiso: new Compromiso({ unidad: 'HORAS_TOTALES', cantidad: 20 }),
    modalidades: ['GRATUITA'],
    habilidades: [habilidadesSeed[0]],
    colectivoId: colectivosSeed[0].id,
    estado: Estado.FINALIZADO,
  }),
];
