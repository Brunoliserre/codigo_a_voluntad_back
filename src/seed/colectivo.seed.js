import * as colectivoService from '../services/colectivo.service.js';

export const seedColectivos = async () => {
  // Con localidad: la ubicación se resuelve contra la API de Geo.
  const comedor = await colectivoService.crearColectivo({
    nombre: 'Comedor Alegre',
    descripcion: 'Comedor infantil en Liniers',
    tipoColectivo: 'ASOCIACION_BARRIAL',
    localidadId: '0208401002',
  });

  // Sin localidad: el alcance es nacional.
  const almas = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });

  return { comedor, almas };
};