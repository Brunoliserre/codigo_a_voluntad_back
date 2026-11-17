import { z } from 'zod';
import { textoRequerido } from './comunes.schema.js';

// El código de la habilidad no se recibe: lo genera el service a partir del título
const LARGO_MAXIMO_TITULO = 100;
const tituloDeHabilidad = () =>
  textoRequerido().max(
    LARGO_MAXIMO_TITULO,
    `Debe tener como máximo ${LARGO_MAXIMO_TITULO} caracteres`
  );

export const crearHabilidadSchema = z.strictObject({
  titulo: tituloDeHabilidad(),
  descripcion: textoRequerido(),
});

// Solo se edita el título: el código queda el de alta, porque el front lo usa en URLs y filtros
export const actualizarHabilidadSchema = z.strictObject({
  titulo: tituloDeHabilidad(),
});
