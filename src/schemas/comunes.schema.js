import { z } from 'zod';

// Traduce al español los mensajes por defecto de Zod. Es una configuración global del proceso:
// como todos los schemas importan este archivo, se ejecuta antes de cualquier parse (en la app y en los tests).
z.config(z.locales.es());

// Los mensajes no repiten el nombre del campo porque el error handler ya lo antepone ("Error en el campo 'x': ...").
export const textoRequerido = () =>
  z
    .string({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un texto'),
    })
    .trim()
    .min(1, 'No puede estar vacío');

// Si se omite es válido; si se envía, tiene que ser un texto no vacío.
export const textoOpcional = () => textoRequerido().optional();

// Id de otro recurso (ej: colectivoId): un entero positivo obligatorio.
export const idRequerido = () =>
  z
    .number({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un número'),
    })
    .int('Debe ser un número entero')
    .positive('Debe ser mayor a 0');

// Lista de ids de otros recursos (ej: habilidadIds): enteros positivos y sin repetidos.
// Los repetidos se rechazan acá porque el service los interpretaría como ids inexistentes.
export const listaDeIds = () =>
  z
    .array(idRequerido(), 'Debe ser una lista')
    .refine((ids) => new Set(ids).size === ids.length, 'No puede tener ids repetidos');

// Enum construido a partir de las constantes del dominio (ej: TipoColectivo), para tener una única fuente de verdad.
export const enumDe = (constantes) => {
  const valores = Object.values(constantes);
  return z.enum(valores, {
    error: (issue) =>
      issue.input === undefined ? 'Es obligatorio' : `Debe ser uno de: ${valores.join(', ')}`,
  });
};

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Debe ser un id válido');
