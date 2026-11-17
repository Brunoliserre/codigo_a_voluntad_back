import { z } from 'zod';
import { textoRequerido } from './comunes.schema.js';

// El código de la habilidad no se recibe: lo genera el service a partir del título
export const crearHabilidadSchema = z.strictObject({
  titulo: textoRequerido(),
  descripcion: textoRequerido(),
});

// Solo se edita el título: el código queda el de alta, porque el front lo usa en URLs y filtros
export const actualizarHabilidadSchema = z.strictObject({
  titulo: textoRequerido(),
});
