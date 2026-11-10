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

export const postulacionParamsSchema = z.object({
  id: idRequerido(),
  postulacionId: idRequerido(),
});
