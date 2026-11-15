import { z } from 'zod';
import { idRequerido } from './comunes.schema.js';

export const idParamsSchema = z.object({
  id: idRequerido(),
});

export const perfilParamsSchema = z.object({
  id: idRequerido(),
  perfilId: idRequerido(),
});

export const logroParamsSchema = z.object({
  id: idRequerido(),
  logroId: idRequerido(),
});

// Los ids de provincia de Geo son los códigos de 2 dígitos del INDEC ("02" es CABA, "14" Córdoba)
export const provinciaParamsSchema = z.object({
  id: z.string().regex(/^\d{2}$/, 'Debe ser un id de provincia de 2 dígitos'),
});

export const postulacionParamsSchema = z.object({
  id: idRequerido(),
  postulacionId: idRequerido(),
});
