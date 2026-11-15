import { z } from 'zod';
import { TipoColectivo } from '../domain/colectivo/tipo-colectivo.js';
import {
  enumDe,
  ordenQuery,
  paginacionQuery,
  textoRequerido,
  geoId,
  textoDeBusqueda,
} from './comunes.schema.js';

// strictObject: rechaza con 400 cualquier campo que no esté declarado acá (ej: una clave mal escrita)
export const crearColectivoSchema = z.strictObject({
  nombre: textoRequerido(),
  descripcion: textoRequerido(),
  localidadId: geoId().optional(),
  tipoColectivo: enumDe(TipoColectivo),
});

// Igual que el alta pero todo opcional: solo se cambia lo que viene. localidadId en null borra la
// ubicación (el colectivo pasa a ser de alcance nacional)
export const actualizarColectivoSchema = z
  .strictObject({
    nombre: textoRequerido().optional(),
    descripcion: textoRequerido().optional(),
    localidadId: geoId().nullable().optional(),
    tipoColectivo: enumDe(TipoColectivo).optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Se debe indicar al menos un campo',
  });

// GET /colectivos filtra por texto en el nombre y se pagina como el resto de los listados
export const buscarColectivosQuerySchema = z.strictObject({
  q: textoDeBusqueda().optional(),
  ...paginacionQuery,
  ...ordenQuery,
});
