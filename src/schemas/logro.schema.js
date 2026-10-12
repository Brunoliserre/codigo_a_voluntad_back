import { z } from 'zod';
import { textoRequerido } from './comunes.schema.js';

export const crearLogroSchema = z.strictObject({
  descripcion: textoRequerido(),
  porcentajeConcrecion: z
    .number({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un número'),
    })
    .min(0, 'El porcentaje no puede ser menor a 0')
    .max(100, 'El porcentaje no puede ser mayor a 100'),
  fecha: z.coerce.date().optional(),
});