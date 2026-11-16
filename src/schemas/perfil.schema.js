import { z } from 'zod';
import { UnidadCompromiso } from '../domain/compromiso/unidad-compromiso.js';
import { Modalidad } from '../domain/perfil/modalidad.js';
import { enumDe, fechaOpcional, listaDeIds, textoRequerido } from './comunes.schema.js';

const compromisoSchema = z.strictObject(
  {
    unidad: enumDe(UnidadCompromiso),
    cantidad: z
      .number({
        error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un número'),
      })
      .positive('Debe ser mayor a 0'),
  },
  {
    error: (issue) => {
      if (issue.code !== 'invalid_type') {
        return undefined;
      }
      return issue.input === undefined ? 'Es obligatorio' : 'Debe ser un objeto';
    },
  }
);

const modalidadesSchema = () =>
  z.array(enumDe(Modalidad), 'Debe ser una lista').min(1, 'Debe indicar al menos una');

const cupoSchema = () =>
  z
    .number({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un número'),
    })
    .int('Debe ser un número entero')
    .min(1, 'Debe ser 1 o más');

const habilidadesRequeridasSchema = () => listaDeIds().min(1, 'Debe indicar al menos una');

export const crearPerfilSchema = z.strictObject({
  descripcion: textoRequerido(),
  compromiso: compromisoSchema,
  modalidades: modalidadesSchema(),
  habilidadesRequeridasIds: habilidadesRequeridasSchema(),
  habilidadesOpcionalesIds: listaDeIds().default([]),
  // Sin cupo no hay límite de colaboraciones para el perfil
  cupo: cupoSchema().optional(),
  // Si no se indica, la búsqueda del perfil nace abierta y sin fecha de cierre
  busquedaAbierta: z.boolean({ error: 'Debe ser verdadero o falso' }).default(true),
  busquedaHasta: fechaOpcional(),
});

export const actualizarPerfilSchema = z
  .strictObject({
    descripcion: textoRequerido().optional(),
    compromiso: compromisoSchema.optional(),
    modalidades: modalidadesSchema().optional(),
    habilidadesRequeridasIds: habilidadesRequeridasSchema().optional(),
    habilidadesOpcionalesIds: listaDeIds().optional(),
    // null quita el límite
    cupo: cupoSchema().nullable().optional(),
    // busquedaHasta en null deja la búsqueda sin fecha; si la fecha ya pasó lo decide el service,
    // porque depende también de lo guardado
    busquedaAbierta: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    busquedaHasta: fechaOpcional().nullable(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });
