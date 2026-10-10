import { z } from 'zod';
import { UnidadCompromiso } from '../domain/compromiso/unidad-compromiso.js';
import { Modalidad } from '../domain/perfil/modalidad.js';
import { enumDe, listaDeIds, textoRequerido } from './comunes.schema.js';

// El objeto anidado también es strict: strictObject solo protege el nivel donde se declara.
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

// El id no se recibe: lo genera la base
export const crearPerfilSchema = z.strictObject({
  descripcion: textoRequerido(),
  compromiso: compromisoSchema,
  modalidades: z.array(enumDe(Modalidad), 'Debe ser una lista').min(1, 'Debe indicar al menos una'),
  habilidadesRequeridasIds: listaDeIds().min(1, 'Debe indicar al menos una'),
  habilidadesOpcionalesIds: listaDeIds().default([]),
});