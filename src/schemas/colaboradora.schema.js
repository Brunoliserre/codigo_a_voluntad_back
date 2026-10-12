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

export const buscarColaboradorasQuerySchema = z
  .strictObject({
    potencialesParaProyectoId: idRequerido().optional(),
    potencialesParaPerfilId: idRequerido().optional(),
  })
  .refine(
    (datos) => Boolean(datos.potencialesParaProyectoId) === Boolean(datos.potencialesParaPerfilId),
    {
      message:
        'Se deben proporcionar tanto potencialesParaProyectoId como potencialesParaPerfilId para buscar por perfil',
    }
  );

// Los medios guardados no se conocen acá: las reglas que dependen de ellos las valida el service
// sobre el estado resultante. medioPreferido en null borra el medio preferido.
export const actualizarColaboradoraSchema = z
  .strictObject({
    aceptaMensajesInternos: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    aceptaNotificacionesExternas: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    medioPreferido: enumDe(TipoMedioDeContacto).nullable().optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });
