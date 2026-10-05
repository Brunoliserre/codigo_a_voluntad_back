import { z } from 'zod';

// Los params de la URL siempre llegan como string: coerce los convierte a número antes de validar.
// Los mensajes no repiten el nombre del campo porque el error handler ya lo antepone ("Error en el campo 'id': ...").
export const idParamsSchema = z.object({
  id: z.coerce
    .number('Debe ser un número')
    .int('Debe ser un número entero')
    .positive('Debe ser mayor a 0'),
});
