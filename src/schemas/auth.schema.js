import { z } from 'zod';
import { crearColaboradoraSchema } from './colaboradora.schema.js';
import { crearColectivoSchema } from './colectivo.schema.js';
import { Rol } from '../domain/usuario/rol.js';

export const LARGO_MINIMO_PASSWORD = 8;
const LARGO_MAXIMO_PASSWORD = 128;

const textoObligatorio = (issue) =>
  issue.input === undefined ? 'Es obligatorio' : 'Debe ser un texto';

// Se normaliza (sin espacios y en minúsculas) antes de validar, así "Ana@Mail.com " y "ana@mail.com"
// son la misma cuenta
const email = () =>
  z
    .string({ error: textoObligatorio })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Debe ser un email válido' }));

// Sin trim: los espacios pueden ser parte de la contraseña
const passwordNueva = () =>
  z
    .string({ error: textoObligatorio })
    .min(LARGO_MINIMO_PASSWORD, `Debe tener al menos ${LARGO_MINIMO_PASSWORD} caracteres`)
    .max(LARGO_MAXIMO_PASSWORD, `No puede tener más de ${LARGO_MAXIMO_PASSWORD} caracteres`);

// El registro crea la cuenta y su perfil en un solo paso. "tipo" decide qué perfil viene en el body,
// y ese perfil se valida con el mismo schema que ya usaban POST /colaboradoras y POST /colectivos.
// No se puede registrar un ADMIN: esas cuentas salen del seed.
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

// En el login no se exige el largo mínimo: si no coincide, el error es el mismo que con cualquier
// contraseña incorrecta
export const loginSchema = z.strictObject({
  email: email(),
  password: z.string({ error: textoObligatorio }).min(1, 'No puede estar vacío'),
});
