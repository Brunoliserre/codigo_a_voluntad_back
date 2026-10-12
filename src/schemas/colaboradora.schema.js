import { z } from 'zod';
import { enumDe, listaDeIds, textoOpcional, textoRequerido } from './comunes.schema.js';
import { TipoMedioDeContacto } from '../domain/colaboradora/tipo-medio-de-contacto.js';
import { TipoPronombre } from '../domain/colaboradora/tipo-pronombre.js';
import { idRequerido } from './comunes.schema.js';

const medioDeContactoSchema = z.strictObject({
  tipo: enumDe(TipoMedioDeContacto),
  valor: textoRequerido(),
});

const pronombreSchema = z.strictObject({
  pronombre: enumDe(TipoPronombre),
  otroPronombre: textoOpcional(),
});

export const crearColaboradoraSchema = z
  .strictObject({
    nombre: textoOpcional(),
    apellido: textoOpcional(),
    nickname: textoOpcional(),
    cuentaGithub: textoOpcional(),
    cuentaGitlab: textoOpcional(),
    presentacion: textoOpcional(),
    mediosDeContacto: z.array(medioDeContactoSchema).default([]),
    aceptaMensajesInternos: z.boolean({ error: 'Debe ser verdadero o falso' }).default(false),
    pronombres: z.array(pronombreSchema).default([]),
    habilidadIds: listaDeIds().default([]),
  })
  // Una colaboradora se identifica con un nickname o con nombre y apellido completos.
  // Es una regla entre campos, así que no puede vivir en ninguno de ellos por separado.
  .superRefine((datos, ctx) => {
    const tieneNickname = Boolean(datos.nickname);
    const tieneNombreCompleto = Boolean(datos.nombre && datos.apellido);

    if (!tieneNickname && !tieneNombreCompleto) {
      ctx.addIssue({
        code: 'custom',
        path: ['nickname'],
        message: 'Se requiere al menos un nickname o un nombre y apellido',
      });
    }
  });

  export const buscarColaboradorasQuerySchema = z
  .strictObject({
    proyectoId: idRequerido().optional(),
    perfilId: idRequerido().optional(),
  })
  .refine(
    (datos) =>
      (datos.proyectoId && datos.perfilId) || (!datos.proyectoId && !datos.perfilId),
    {
      message: 'Se deben proporcionar tanto proyectoId como perfilId para buscar por perfil',
    }
  );