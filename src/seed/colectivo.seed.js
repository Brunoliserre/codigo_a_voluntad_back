import { Colectivo } from '../domain/colectivo/colectivo.js';

export const colectivosSeed = [
  new Colectivo({
    id: 1,
    nombre: 'Almas Caritativas',
    descripcion: 'Ayuda sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  }),
];
