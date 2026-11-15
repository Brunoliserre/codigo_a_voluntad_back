import { z } from 'zod';
import {
  codigosEnQuery,
  enumDe,
  listaDeIds,
  ordenQuery,
  paginacionQuery,
  textoDeBusqueda,
  textoOpcional,
  textoRequerido,
} from './comunes.schema.js';
import { TipoMedioDeContacto } from '../domain/colaboradora/tipo-medio-de-contacto.js';
import { TipoPronombre } from '../domain/colaboradora/tipo-pronombre.js';

const medioDeContactoSchema = z.strictObject({
  tipo: enumDe(TipoMedioDeContacto),
  valor: textoRequerido(),
});

// A lo sumo un medio de cada tipo (decisión 58 del front): con dos emails, el preferido y el envío
// externo no sabrían cuál usar. Es una regla del body mismo (no depende de lo guardado), así que es
// un 400 de validación, en el registro y al editar. El error señala el segundo medio repetido
const mediosDeContactoSchema = z
  .array(medioDeContactoSchema, 'Debe ser una lista')
  .superRefine((medios, ctx) => {
    const vistos = new Set();
    medios.forEach((medio, i) => {
      if (vistos.has(medio.tipo)) {
        ctx.addIssue({
          code: 'custom',
          path: [i, 'tipo'],
          message: `Ya hay un medio de contacto de tipo ${medio.tipo}: se admite uno por tipo`,
        });
      }
      vistos.add(medio.tipo);
    });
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
    mediosDeContacto: mediosDeContactoSchema.default([]),
    aceptaMensajesInternos: z.boolean({ error: 'Debe ser verdadero o falso' }).default(false),
    aceptaNotificacionesExternas: z.boolean({ error: 'Debe ser verdadero o falso' }).default(false),
    medioPreferido: enumDe(TipoMedioDeContacto).optional(),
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

    // Lo externo replica los mensajes internos, y necesita al menos un medio por donde salir.
    if (datos.aceptaNotificacionesExternas && !datos.aceptaMensajesInternos) {
      ctx.addIssue({
        code: 'custom',
        path: ['aceptaNotificacionesExternas'],
        message: 'Para aceptar notificaciones externas hay que aceptar mensajes internos',
      });
    }

    if (datos.aceptaNotificacionesExternas && datos.mediosDeContacto.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['aceptaNotificacionesExternas'],
        message:
          'Para aceptar notificaciones externas hay que registrar al menos un medio de contacto',
      });
    }

    if (
      datos.medioPreferido &&
      !datos.mediosDeContacto.some((medio) => medio.tipo === datos.medioPreferido)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['medioPreferido'],
        message: 'Debe ser un tipo de medio de contacto registrado',
      });
    }
  });

// Filtra por los códigos de habilidad (las que tienen al menos uno) y por texto en el nickname, el
// nombre, el apellido o la presentación
export const buscarColaboradorasQuerySchema = z.strictObject({
  q: textoDeBusqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  ...paginacionQuery,
  ...ordenQuery,
});

// Los textos con null se borran y las listas se reemplazan enteras ([] las vacía). Las reglas que
// dependen de lo guardado (identificación, consentimiento, medios) no se conocen acá: las valida el
// service sobre el estado resultante. medioPreferido en null borra el medio preferido.
const textoBorrable = () => textoRequerido().nullable().optional();

export const actualizarColaboradoraSchema = z
  .strictObject({
    nombre: textoBorrable(),
    apellido: textoBorrable(),
    nickname: textoBorrable(),
    cuentaGithub: textoBorrable(),
    cuentaGitlab: textoBorrable(),
    presentacion: textoBorrable(),
    mediosDeContacto: mediosDeContactoSchema.optional(),
    pronombres: z.array(pronombreSchema, 'Debe ser una lista').optional(),
    habilidadIds: listaDeIds().optional(),
    aceptaMensajesInternos: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    aceptaNotificacionesExternas: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    medioPreferido: enumDe(TipoMedioDeContacto).nullable().optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });
