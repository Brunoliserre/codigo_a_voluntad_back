import { z } from 'zod';
import { crearPerfilSchema } from './perfil.schema.js';
import { codigosEnQuery, enumDe, paginacionQuery, textoRequerido } from './comunes.schema.js';
import { Estado } from '../domain/proyecto/estado.js';

// El estado no se recibe: un proyecto nuevo siempre nace ACTIVO
export const crearProyectoSchema = z.strictObject({
  titulo: textoRequerido(),
  descripcion: textoRequerido(),
  perfiles: z.array(crearPerfilSchema, 'Debe ser una lista').min(1, 'Debe indicar al menos uno'),
  enlaceSistema: z.url('Debe ser una URL válida').optional(),
  enlaceCodigoFuente: z.url('Debe ser una URL válida').optional(),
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
