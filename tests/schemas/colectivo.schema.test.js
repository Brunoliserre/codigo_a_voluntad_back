import { describe, expect, test } from '@jest/globals';
import { crearColectivoSchema } from '../../src/schemas/colectivo.schema.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Comedor Alegre',
  descripcion: 'Comedor infantil ubicado en el barrio de Liniers',
  tipoColectivo: 'ASOCIACION_BARRIAL',
  localidadId: '1401401002',
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearColectivoSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearColectivoSchema', () => {
  test('acepta un colectivo completo', () => {
    expect(crearColectivoSchema.parse(datosColectivo())).toEqual(datosColectivo());
  });

  test('acepta un colectivo sin localidad, porque el alcance puede ser nacional', () => {
    const colectivo = crearColectivoSchema.parse(datosColectivo({ localidadId: undefined }));

    expect(colectivo.localidadId).toBeUndefined();
  });

  test('recorta los espacios de los textos', () => {
    const colectivo = crearColectivoSchema.parse(datosColectivo({ nombre: '  Comedor Alegre  ' }));

    expect(colectivo.nombre).toBe('Comedor Alegre');
  });

  test('falla si falta el nombre', () => {
    expect(erroresDe(datosColectivo({ nombre: undefined }))).toEqual([
      ['nombre', 'Es obligatorio'],
    ]);
  });

  test('falla si falta el tipo de colectivo', () => {
    expect(erroresDe(datosColectivo({ tipoColectivo: undefined }))).toEqual([
      ['tipoColectivo', 'Es obligatorio'],
    ]);
  });

  test('falla si el tipo de colectivo no existe y lista los válidos', () => {
    expect(erroresDe(datosColectivo({ tipoColectivo: 'BANANA' }))).toEqual([
      ['tipoColectivo', 'Debe ser uno de: FUNDACION, ASOCIACION_BARRIAL, ONG, ASAMBLEA'],
    ]);
  });

  test('falla si el nombre no es un texto', () => {
    expect(erroresDe(datosColectivo({ nombre: 12345 }))).toEqual([['nombre', 'Debe ser un texto']]);
  });

  test('falla si la localidad no tiene formato de id de Geo', () => {
    expect(erroresDe(datosColectivo({ localidadId: 'pepito' }))).toEqual([
      ['localidadId', 'Debe ser un id de localidad válido'],
    ]);
  });

  test('falla si la localidad no es un texto', () => {
    expect(erroresDe(datosColectivo({ localidadId: 1401401002 }))).toEqual([
      ['localidadId', 'Debe ser un texto'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['nombre', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
      ['tipoColectivo', 'Es obligatorio'],
    ]);
  });

  test('rechaza campos que no están declarados en el schema', () => {
    const resultado = crearColectivoSchema.safeParse(datosColectivo({ tipoColectivos: 'ONG' }));

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['tipoColectivos']);
  });

  test('rechaza el campo viejo ubicacion como texto libre', () => {
    const resultado = crearColectivoSchema.safeParse(datosColectivo({ ubicacion: 'CABA' }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['ubicacion']);
  });
});
