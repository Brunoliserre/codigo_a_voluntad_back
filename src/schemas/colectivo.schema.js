import { z } from 'zod';
import { TipoColectivo } from '../domain/colectivo/tipo-colectivo.js';
import { enumDe, textoOpcional, textoRequerido } from './comunes.schema.js';

// strictObject: rechaza con 400 cualquier campo que no esté declarado acá (ej: una clave mal escrita)
export const crearColectivoSchema = z.strictObject({
  nombre: textoRequerido(),
  descripcion: textoRequerido(),
  ubicacion: textoOpcional(),
  tipoColectivo: enumDe(TipoColectivo),
});
