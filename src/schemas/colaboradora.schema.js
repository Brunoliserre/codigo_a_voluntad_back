import { z } from 'zod';
import {
  codigosEnQuery,
  enumDe,
  listaDeIds,
  ordenQuery,
  paginacionQuery,
  textoDeBusqueda,
  textoHasta,
  textoRequerido,
} from './comunes.schema.js';
import { TipoMedioDeContacto } from '../domain/colaboradora/tipo-medio-de-contacto.js';
import { TipoPronombre } from '../domain/colaboradora/tipo-pronombre.js';

// Los mismos que usa el formulario de registro del front (src/pages/registro/reglas.js): si cambian, cambian en los dos lados
export const LARGO_MAXIMO = Object.freeze({
  nickname: 40,
  nombre: 60,
  apellido: 60,
  otroPronombre: 30,
  presentacion: 1000,
});

// GitHub y GitLab se guardan como nombre de usuario (no la URL), con el formato que admite cada uno.
// GitHub: letras, números y guiones sueltos (no al principio, ni al final, ni dos seguidos), hasta 39
export const USUARIO_GITHUB = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
// GitLab: letras, números, punto, guion y guion bajo; no empieza ni termina con punto ni guion
export const USUARIO_GITLAB = /^[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,253}[A-Za-z0-9_-])?$/;

const usuarioDe = (formato, sitio) =>
  textoRequerido().regex(formato, `Debe ser un nombre de usuario de ${sitio}, no una dirección`);
const usuarioGithub = () => usuarioDe(USUARIO_GITHUB, 'GitHub');
const usuarioGitlab = () => usuarioDe(USUARIO_GITLAB, 'GitLab');

export const CARACTERES_DE_TELEFONO = /^\+?[\d\s()-]+$/;
const MINIMO_DIGITOS = 8;
const MAXIMO_DIGITOS = 15;

const problemaDelValor = (tipo, valor) => {
  if (tipo === TipoMedioDeContacto.EMAIL) {
    return z.email().safeParse(valor).success ? null : 'Debe ser un email válido';
  }
  if (!CARACTERES_DE_TELEFONO.test(valor)) {
    return 'Debe ser un número de teléfono: solo dígitos, espacios, guiones, paréntesis y un + al principio';
  }
  const digitos = valor.replace(/\D/g, '').length;
  if (digitos < MINIMO_DIGITOS || digitos > MAXIMO_DIGITOS) {
    return `Debe tener entre ${MINIMO_DIGITOS} y ${MAXIMO_DIGITOS} dígitos, con el código de área`;
  }
  return null;
};

const medioDeContactoSchema = z
  .strictObject({
    tipo: enumDe(TipoMedioDeContacto),
    valor: textoRequerido(),
  })
  .superRefine(
    (medio, ctx) => {
      const problema = problemaDelValor(medio.tipo, medio.valor);
      if (problema) ctx.addIssue({ code: 'custom', path: ['valor'], message: problema });
    },
    // Zod corre los chequeos del objeto aunque sus campos tengan errores: acá se espera a que no haya
    { when: (payload) => payload.issues.length === 0 }
  );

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
  otroPronombre: textoHasta(LARGO_MAXIMO.otroPronombre).optional(),
});

export const crearColaboradoraSchema = z
  .strictObject({
    nombre: textoHasta(LARGO_MAXIMO.nombre).optional(),
    apellido: textoHasta(LARGO_MAXIMO.apellido).optional(),
    nickname: textoHasta(LARGO_MAXIMO.nickname).optional(),
    cuentaGithub: usuarioGithub().optional(),
    cuentaGitlab: usuarioGitlab().optional(),
    presentacion: textoHasta(LARGO_MAXIMO.presentacion).optional(),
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

// Filtra por los códigos de habilidad (las que tienen al menos uno), por texto en el nickname, el
// nombre, el apellido o la presentación y por si aceptan mensajes internos. La query llega como
// texto, igual que ?aceptaPostulaciones= de los proyectos
export const buscarColaboradorasQuerySchema = z.strictObject({
  q: textoDeBusqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  aceptaMensajes: z
    .enum(['true', 'false'], { error: 'Debe ser true o false' })
    .transform((valor) => valor === 'true')
    .optional(),
  ...paginacionQuery,
  ...ordenQuery,
});

// Los textos con null se borran y las listas se reemplazan enteras ([] las vacía). Las reglas que
// dependen de lo guardado (identificación, consentimiento, medios) no se conocen acá: las valida el
// service sobre el estado resultante. medioPreferido en null borra el medio preferido.
const borrable = (schema) => schema.nullable().optional();

export const actualizarColaboradoraSchema = z
  .strictObject({
    nombre: borrable(textoHasta(LARGO_MAXIMO.nombre)),
    apellido: borrable(textoHasta(LARGO_MAXIMO.apellido)),
    nickname: borrable(textoHasta(LARGO_MAXIMO.nickname)),
    cuentaGithub: borrable(usuarioGithub()),
    cuentaGitlab: borrable(usuarioGitlab()),
    presentacion: borrable(textoHasta(LARGO_MAXIMO.presentacion)),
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
