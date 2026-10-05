import { z } from 'zod';
import { idRequerido } from './comunes.schema.js';

// Se reciben solo las referencias al proyecto y a la colaboradora: el id y la fecha de inicio los genera el sistema
export const crearColaboracionSchema = z.strictObject({
  proyectoId: idRequerido(),
  colaboradoraId: idRequerido(),
});
