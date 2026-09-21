import { z } from 'zod';
import { textoRequerido } from './comunes.schema.js';

// El código de la habilidad no se recibe: lo genera el service a partir del título
export const crearHabilidadSchema = z.strictObject({
  titulo: textoRequerido(),
  descripcion: textoRequerido(),
});
