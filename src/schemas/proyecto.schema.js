import { z } from 'zod';
import { crearPerfilSchema } from './perfil.schema.js';
import {
  codigosEnQuery,
  enumDe,
  fechaOpcional,
  paginacionQuery,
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

// Actualizar estado de proyecto, por ahora solo finalizar
export const actualizarProyectoSchema = z.strictObject({
  estado: z.literal(Estado.FINALIZADO),
});

// Filtra por los códigos de habilidad requeridos en algún perfil, y por estado
export const buscarProyectosQuerySchema = z.strictObject({
  habilidades: codigosEnQuery().optional(),
  estado: enumDe(Estado).optional(),
  ...paginacionQuery,
});

// Proyectos de un colectivo (GET /colectivos/:id/proyectos): el colectivo ya viene en la URL
export const proyectosDelColectivoQuerySchema = z.strictObject({
  estado: enumDe(Estado).optional(),
  ...paginacionQuery,
});
