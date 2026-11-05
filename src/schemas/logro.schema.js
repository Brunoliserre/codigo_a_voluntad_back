import { z } from 'zod';
import { fechaOpcional, textoRequerido } from './comunes.schema.js';

const porcentajeSchema = () =>
  z
    .number({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un número'),
    })
    .min(0, 'No puede ser menor a 0')
    .max(100, 'No puede ser mayor a 100');

// El id no se recibe: lo genera el dominio. Si se omite la fecha, el logro toma la actual
export const crearLogroSchema = z.strictObject({
  descripcion: textoRequerido(),
  porcentajeConcrecion: porcentajeSchema(),
  fecha: fechaOpcional(),
});

// Solo se cambian los campos enviados, con las mismas reglas que al crear
export const actualizarLogroSchema = z
  .strictObject({
    descripcion: textoRequerido().optional(),
    porcentajeConcrecion: porcentajeSchema().optional(),
    fecha: fechaOpcional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });
