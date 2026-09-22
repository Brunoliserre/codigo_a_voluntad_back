import { z } from 'zod';
import { UnidadCompromiso } from '../domain/compromiso/unidad-compromiso.js';
import { Modalidad } from '../domain/proyecto/modalidad.js';
import { enumDe, idRequerido, listaDeIds, textoRequerido } from './comunes.schema.js';
import { Estado } from '../domain/proyecto/estado.js';

// El objeto anidado también es strict: strictObject solo protege el nivel donde se declara.
// El error personalizado solo cubre "falta" o "no es un objeto"; para el resto de los problemas
// (ej: campos desconocidos) devuelve undefined y Zod usa su mensaje por defecto.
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

// El estado no se recibe: un proyecto nuevo siempre nace ACTIVO
export const crearProyectoSchema = z.strictObject({
  titulo: textoRequerido(),
  descripcion: textoRequerido(),
  compromiso: compromisoSchema,
  modalidades: z.array(enumDe(Modalidad), 'Debe ser una lista').default([]),
  habilidadIds: listaDeIds().default([]),
  colectivoId: idRequerido(),
});

// Actualizar estado de proyecto, por ahora solo finalizar
export const actualizarProyectoSchema = z.strictObject({
  estado: z.literal(Estado.FINALIZADO),
});
