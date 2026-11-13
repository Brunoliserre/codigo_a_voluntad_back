import * as colectivoService from '../services/colectivo.service.js';

export const seedColectivos = async () => {
  const comedor = await colectivoService.crearColectivo({
    nombre: 'Comedor Alegre',
    descripcion: 'Comedor infantil en Córdoba',
    tipoColectivo: 'ASOCIACION_BARRIAL',
    localidadId: '1401401002',
  });

  const almas = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });

  return { comedor, almas };
};
