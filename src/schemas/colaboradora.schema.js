import { z } from 'zod';
import { objectIdSchema } from './comunes.schema.js';
import { TipoMedioDeContacto } from '../domain/colaboradora/tipo-medio-de-contacto.js';
import { TipoPronombre } from '../domain/colaboradora/tipo-pronombre.js';

const medioDeContactoSchema = z.strictObject({
  tipo: z.enum(Object.values(TipoMedioDeContacto)),
  valor: z.string().min(1),
});

const pronombreSchema = z.strictObject({
  pronombre: z.enum(Object.values(TipoPronombre)),
  otroPronombre: z.string().min(1).optional(),
});

export const crearColaboradoraSchema = z.strictObject({
  nombre: z.string().min(1).optional(),
  apellido: z.string().min(1).optional(),
  nickname: z.string().min(1).optional(),
  cuentaGithub: z.string().min(1).optional(),
  cuentaGitlab: z.string().min(1).optional(),
  presentacion: z.string().min(1).optional(),
  mediosDeContacto: z.array(medioDeContactoSchema).default([]),
  aceptaMensajesInternos: z.boolean().default(false),
  pronombres: z.array(pronombreSchema).default([]),
  habilidadIds: z.array(objectIdSchema).default([]),
});
