import { Habilidad } from '../domain/habilidad/habilidad.js';

export const habilidadesSeed = [
  new Habilidad({
    id: 1,
    titulo: 'Desarrollo Web React',
    codigo: 'desarrollo_web_react',
    descripcion: 'Frontend con React',
  }),
  new Habilidad({ id: 2, titulo: 'Node.js', codigo: 'node.js', descripcion: 'Backend con Node' }),
];
