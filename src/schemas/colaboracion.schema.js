import { z } from 'zod';
import {
  enumDe,
  idRequerido,
  ordenQuery,
  paginacionQuery,
  textoOpcional,
} from './comunes.schema.js';
import { EstadoColaboracion } from '../domain/colaboracion/estado-colaboracion.js';

// Quién se postula sale de la sesión y el proyecto, de la URL: el body solo trae el perfil
export const postularseSchema = z.strictObject({
  perfilId: idRequerido(),
  anonima: z.boolean('Debe ser verdadero o falso').default(false),
});

const estadosPermitidos = (...estados) =>
  enumDe(Object.fromEntries(estados.map((estado) => [estado, EstadoColaboracion[estado]])));

// El motivo es de la baja, así que solo tiene sentido al pasar a FINALIZADA
const cambioDeEstado = (...estados) =>
  z
    .strictObject({
      estado: estadosPermitidos(...estados),
      motivo: textoOpcional(),
    })
    .refine((cambio) => cambio.motivo === undefined || cambio.estado === 'FINALIZADA', {
      path: ['motivo'],
      error: 'Solo se puede indicar al pasar a FINALIZADA',
    });

// Lo que puede pedir el colectivo sobre una postulación de su proyecto
export const resolverPostulacionSchema = cambioDeEstado('ACEPTADA', 'RECHAZADA', 'FINALIZADA');

// Lo que puede pedir la colaboradora sobre una postulación propia
export const resolverPostulacionPropiaSchema = cambioDeEstado('CANCELADA', 'FINALIZADA');

// El listado público de colaboraciones: solo paginación y orden
export const listarColaboracionesQuerySchema = z.strictObject({
  ...paginacionQuery,
  ...ordenQuery,
});

// Las postulaciones de un proyecto o de una colaboradora: solo paginación y orden
export const listarPostulacionesQuerySchema = z.strictObject({
  ...paginacionQuery,
  ...ordenQuery,
});
