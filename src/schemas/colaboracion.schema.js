import { z } from 'zod';
import { idRequerido } from './comunes.schema.js';

// La fecha de inicio y el id los genera el sistema
export const crearColaboracionSchema = z.strictObject({
  proyectoId: idRequerido(),
  perfilId: idRequerido(),
  colaboradoraId: idRequerido(),
  anonima: z.boolean('Debe ser verdadero o falso').default(false),
});