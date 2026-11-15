import { z } from 'zod';
import { crearPerfilSchema } from './perfil.schema.js';
import {
  codigosEnQuery,
  enumDe,
  fechaOpcional,
  geoId,
  ORDENES,
  paginacionQuery,
  textoDeBusqueda,
  textoRequerido,
} from './comunes.schema.js';
import { Estado } from '../domain/proyecto/estado.js';

// El estado no se recibe: un proyecto nuevo siempre nace ACTIVO
export const crearProyectoSchema = z.strictObject({
  titulo: textoRequerido(),
  descripcion: textoRequerido(),
  perfiles: z.array(crearPerfilSchema, 'Debe ser una lista').min(1, 'Debe indicar al menos uno'),
  enlaceSistema: z.url('Debe ser una URL válida').optional(),
  enlaceCodigoFuente: z.url('Debe ser una URL válida').optional(),
  // Si no se indica, la búsqueda de colaboraciones nace abierta y sin fecha de cierre
  busquedaAbierta: z.boolean({ error: 'Debe ser verdadero o falso' }).default(true),
  busquedaHasta: fechaOpcional(),
  // colectivoId no se recibe: el dueño es el colectivo de la sesión
});

// Solo se cambia lo que viene; los enlaces en null se borran. El único estado que se acepta es
// FINALIZADO: un proyecto no vuelve a ACTIVO. busquedaHasta en null deja la convocatoria sin fecha;
// si la fecha ya pasó lo decide el service, porque depende también de lo guardado
export const actualizarProyectoSchema = z
  .strictObject({
    titulo: textoRequerido().optional(),
    descripcion: textoRequerido().optional(),
    enlaceSistema: z.url('Debe ser una URL válida').nullable().optional(),
    enlaceCodigoFuente: z.url('Debe ser una URL válida').nullable().optional(),
    estado: z.literal(Estado.FINALIZADO).optional(),
    busquedaAbierta: z.boolean({ error: 'Debe ser verdadero o falso' }).optional(),
    busquedaHasta: fechaOpcional().nullable(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });

// Filtra por los códigos de habilidad requeridos en algún perfil, por estado, por si hoy reciben
// postulaciones y por texto en el título o la descripción. La query llega como texto, igual que
// ?leido= de los mensajes
// Además de recientes y antiguos, los proyectos se pueden ordenar por título (A-Z), por avance (el que
// más avanzó primero) y por cierre (la convocatoria que vence primero)
export const ORDENES_DE_PROYECTOS = {
  ...ORDENES,
  TITULO: 'titulo',
  AVANCE: 'avance',
  CIERRE: 'cierre',
};

export const buscarProyectosQuerySchema = z.strictObject({
  q: textoDeBusqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  estado: enumDe(Estado).optional(),
  aceptaPostulaciones: z
    .enum(['true', 'false'], { error: 'Debe ser true o false' })
    .transform((valor) => valor === 'true')
    .optional(),
  provincia: geoId('Debe ser un id de provincia válido').optional(),
  ...paginacionQuery,
  orden: enumDe(ORDENES_DE_PROYECTOS).default(ORDENES_DE_PROYECTOS.RECIENTES),
});
