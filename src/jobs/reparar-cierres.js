import cron from 'node-cron';
import { repararCierresAMedias } from '../services/proyecto.service.js';

// Reparación periódica de cierres que quedaron a medias (proyecto.service#repararCierresAMedias).
// Corre al arrancar y después con un cron, por defecto cada 10 minutos
const CRON_POR_DEFECTO = '*/10 * * * *';

export const reparar = async () => {
  try {
    const { reparados, fallidos } = await repararCierresAMedias();
    if (reparados.length > 0) {
      console.log(`Cierres a medias reparados: ${reparados.length} (${reparados.join(', ')})`);
    }
    for (const { id, error } of fallidos) {
      console.error(`No se pudo reparar el cierre del proyecto ${id}: ${error.message}`);
    }
  } catch (error) {
    console.error(`No se pudieron revisar los cierres a medias: ${error.message}`);
  }
};

// Nunca frena el arranque: si la primera pasada falla, lo vuelve a intentar el cron.
// Devuelve la tarea para poder detenerla
export const iniciar = () => {
  const expresion = process.env.REPARAR_CIERRES_CRON ?? CRON_POR_DEFECTO;
  if (!cron.validate(expresion)) {
    throw new Error(`REPARAR_CIERRES_CRON no es una expresión cron válida: ${expresion}`);
  }
  reparar();
  return cron.schedule(expresion, reparar);
};
