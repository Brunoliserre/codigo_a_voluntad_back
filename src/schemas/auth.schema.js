import { z } from 'zod';
import { crearColaboradoraSchema } from './colaboradora.schema.js';
import { crearColectivoSchema } from './colectivo.schema.js';
import { Rol } from '../domain/usuario/rol.js';

export const LARGO_MINIMO_PASSWORD = 8;
const LARGO_MAXIMO_PASSWORD = 128;

const textoObligatorio = (issue) =>
  issue.input === undefined ? 'Es obligatorio' : 'Debe ser un texto';

const email = () =>
  z
    .string({ error: textoObligatorio })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Debe ser un email válido' }));

const passwordNueva = () =>
  z
    .string({ error: textoObligatorio })
    .min(LARGO_MINIMO_PASSWORD, `Debe tener al menos ${LARGO_MINIMO_PASSWORD} caracteres`)
    .max(LARGO_MAXIMO_PASSWORD, `No puede tener más de ${LARGO_MAXIMO_PASSWORD} caracteres`);

export const registroSchema = z.discriminatedUnion(
  'tipo',
  [
    z.strictObject({
      tipo: z.literal(Rol.COLABORADORA),
      email: email(),
      password: passwordNueva(),
      colaboradora: crearColaboradoraSchema,
    }),
    z.strictObject({
      tipo: z.literal(Rol.COLECTIVO),
      email: email(),
      password: passwordNueva(),
      colectivo: crearColectivoSchema,
    }),
  ],
  { error: `Debe ser uno de: ${Rol.COLABORADORA}, ${Rol.COLECTIVO}` }
);

export const emailDisponibleQuerySchema = z.strictObject({
  email: email(),
});

export const loginSchema = z.strictObject({
  email: email(),
  password: z.string({ error: textoObligatorio }).min(1, 'No puede estar vacío'),
});
