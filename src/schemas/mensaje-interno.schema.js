import { z } from 'zod';
import { idRequerido, ordenQuery, paginacionQuery, textoRequerido } from './comunes.schema.js';

export const LARGO_MAXIMO_MENSAJE = 1000;

export const mensajesParamsSchema = z.object({ id: idRequerido() });

export const mensajeParamsSchema = z.object({ id: idRequerido(), mensajeId: idRequerido() });

// El remitente no se envía: es el usuario del token, que tiene que ser del colectivo dueño del proyecto
export const enviarMensajeSchema = z.strictObject({
  proyectoId: idRequerido(),
  perfilId: idRequerido().optional(),
  contenido: textoRequerido().max(
    LARGO_MAXIMO_MENSAJE,
    `Máximo ${LARGO_MAXIMO_MENSAJE} caracteres`
  ),
});

// La query siempre llega como texto: se convierte a booleano después de validar
export const listarMensajesQuerySchema = z.strictObject({
  leido: z
    .enum(['true', 'false'], { error: 'Debe ser true o false' })
    .transform((valor) => valor === 'true')
    .optional(),
  ...paginacionQuery,
  ...ordenQuery,
});

// El contador no recibe filtros. Se rechaza cualquier parámetro (400), como en los listados, para que
// un ?leido=true no parezca un filtro que se aplicó
export const contarNoLeidosQuerySchema = z.strictObject({});

// Marca el mensaje como leído (true) o lo vuelve a dejar sin leer (false). No admite otros campos
export const actualizarLeidoSchema = z.strictObject({
  leido: z.boolean({ error: 'Debe ser verdadero o falso' }),
});
