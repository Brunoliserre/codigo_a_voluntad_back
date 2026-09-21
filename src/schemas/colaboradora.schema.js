import { z } from 'zod';
import { TipoPronombre } from '../domain/colaboradora/tipo-pronombre.js';
import { enumDe, listaDeIds, textoOpcional, textoRequerido } from './comunes.schema.js';

// Los objetos anidados también son strict: strictObject solo protege el nivel donde se declara
const pronombreSchema = z.strictObject({
  pronombre: enumDe(TipoPronombre),
  otroPronombre: textoOpcional(),
});

export const crearColaboradoraSchema = z
  .strictObject({
    nickname: textoOpcional(),
    nombre: textoOpcional(),
    apellido: textoOpcional(),
    cuentaGithub: textoOpcional(),
    cuentaGitlab: textoOpcional(),
    presentacion: textoOpcional(),
    datoContacto: textoRequerido(),
    pronombres: z.array(pronombreSchema, 'Debe ser una lista').default([]),
    habilidadIds: listaDeIds().default([]),
  })
  // Regla entre campos: se identifica con un nickname, o con nombre y apellido.
  // "when" hace que corra aunque otros campos tengan errores, para informar todos los errores juntos
  // (es seguro porque la regla solo mira si los valores existen, no su tipo).
  .refine(({ nickname, nombre, apellido }) => Boolean(nickname || (nombre && apellido)), {
    error: 'Se requiere al menos un nickname o un nombre y apellido',
    path: ['nickname'],
    when: () => true,
  });
