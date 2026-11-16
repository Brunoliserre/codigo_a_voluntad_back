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

export const textoHasta = (largo) =>
  textoRequerido().max(largo, `Debe tener como máximo ${largo} caracteres`);

// Texto libre de búsqueda (?q=). Se recorta; el escape y los acentos los resuelve el repository
export const textoDeBusqueda = () =>
  z
    .string({ error: 'Debe ser un texto' })
    .trim()
    .min(1, 'No puede estar vacío')
    .max(100, 'Debe tener como máximo 100 caracteres');

// Fecha opcional en formato ISO 8601 con hora (ej: 2026-10-01T12:00:00Z), como la documenta Swagger.
// No se usa z.coerce.date() porque convierte null, true o 0 en 1970-01-01 sin dar error.
const MENSAJE_FECHA = 'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z';
export const fechaOpcional = () =>
  z.iso
    .datetime({ offset: true, error: MENSAJE_FECHA })
    .transform((texto) => new Date(texto))
    .optional();

// Ids de dominio: UUID generado por la entidad (nunca el _id de Mongo)
export const idRequerido = () =>
  z.uuid({
    error: (issue) => {
      if (issue.input === undefined) return 'Es obligatorio';
      return issue.code === 'invalid_type' ? 'Debe ser un texto' : 'Debe ser un id válido';
    },
  });

export const listaDeIds = () =>
  z
    .array(idRequerido(), { error: 'Debe ser una lista' })
    .refine((ids) => new Set(ids).size === ids.length, 'No puede tener ids repetidos');

// Enum construido a partir de las constantes del dominio (ej: TipoColectivo), para tener una única fuente de verdad.
export const enumDe = (constantes) => {
  const valores = Object.values(constantes);
  return z.enum(valores, {
    error: (issue) =>
      issue.input === undefined ? 'Es obligatorio' : `Debe ser uno de: ${valores.join(', ')}`,
  });
};

// Lista de códigos de habilidad que llega en la query como un array JSON: ?habilidades=["a","b"].
// Express la entrega como texto, así que primero se parsea y después se valida como lista.
export const codigosEnQuery = () =>
  z
    .string({ error: 'Debe ser una lista JSON, por ejemplo ["desarrollo_web_react"]' })
    .transform((texto, ctx) => {
      try {
        return JSON.parse(texto);
      } catch {
        ctx.addIssue({
          code: 'custom',
          message: 'Debe ser una lista JSON, por ejemplo ["desarrollo_web_react"]',
        });
        return z.NEVER;
      }
    })
    .pipe(
      z.array(textoRequerido(), { error: 'Debe ser una lista' }).min(1, 'Debe indicar al menos uno')
    );

// Paginación de los listados: ?pagina=2&limite=10. En la query todo llega como texto, por eso z.coerce
// lo convierte a número. Si no se envían, se devuelve la primera página de 10.
const numeroEnQuery = () =>
  z.coerce
    .number({ error: 'Debe ser un número' })
    .int('Debe ser un número entero')
    .min(1, 'Debe ser 1 o más');

export const paginacionQuery = {
  pagina: numeroEnQuery().default(1),
  limite: numeroEnQuery().max(50, 'No puede ser más de 50').default(10),
};

// Orden de los listados: ?orden=recientes (por defecto, lo último que se dio de alta primero) o
// ?orden=antiguos. Es el orden de alta, no un campo que elija quien consulta.
export const ORDENES = { RECIENTES: 'recientes', ANTIGUOS: 'antiguos' };

export const ordenQuery = {
  orden: enumDe(ORDENES).default(ORDENES.RECIENTES),
};

export const geoId = (mensaje = 'Debe ser un id de localidad válido') => {
  return z.string({ error: 'Debe ser un texto' }).regex(/^\d+$/, mensaje);
};
