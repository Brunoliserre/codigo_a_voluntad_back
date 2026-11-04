import { describe, expect, test } from '@jest/globals';
import { crearLogroSchema, actualizarLogroSchema } from '../../src/schemas/logro.schema.js';

const erroresDe = (schema, datos) =>
  schema.safeParse(datos).error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearLogroSchema', () => {
  test('acepta un logro sin fecha', () => {
    expect(crearLogroSchema.parse({ descripcion: 'Prototipo', porcentajeConcrecion: 30 })).toEqual({
      descripcion: 'Prototipo',
      porcentajeConcrecion: 30,
    });
  });

  test('convierte la fecha enviada como texto', () => {
    const logro = crearLogroSchema.parse({
      descripcion: 'Prototipo',
      porcentajeConcrecion: 30,
      fecha: '2026-10-01T12:00:00.000Z',
    });

    expect(logro.fecha).toEqual(new Date('2026-10-01T12:00:00.000Z'));
  });

  test.each([
    ['un texto que no es fecha', 'no-es-fecha'],
    ['una fecha sin hora', '2026-10-01'],
    ['una fecha imposible', '2026-13-45T12:00:00Z'],
    ['null', null],
    ['un booleano', true],
    ['un número', 0],
  ])('falla si la fecha es %s', (_caso, fecha) => {
    expect(
      erroresDe(crearLogroSchema, { descripcion: 'Prototipo', porcentajeConcrecion: 30, fecha })
    ).toEqual([['fecha', 'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z']]);
  });

  test('falla si faltan la descripción o el porcentaje', () => {
    expect(erroresDe(crearLogroSchema, {})).toEqual([
      ['descripcion', 'Es obligatorio'],
      ['porcentajeConcrecion', 'Es obligatorio'],
    ]);
  });
});

describe('actualizarLogroSchema', () => {
  test('acepta un solo campo', () => {
    expect(actualizarLogroSchema.parse({ porcentajeConcrecion: 45 })).toEqual({
      porcentajeConcrecion: 45,
    });
  });

  test('acepta solo la fecha, con zona horaria', () => {
    expect(actualizarLogroSchema.parse({ fecha: '2026-10-01T09:00:00-03:00' })).toEqual({
      fecha: new Date('2026-10-01T12:00:00.000Z'),
    });
  });

  test('falla si no se envía ningún campo', () => {
    expect(erroresDe(actualizarLogroSchema, {})).toEqual([
      ['', 'Se debe indicar al menos un campo'],
    ]);
  });

  test.each([
    [-1, 'No puede ser menor a 0'],
    [101, 'No puede ser mayor a 100'],
    ['50', 'Debe ser un número'],
  ])('falla con el porcentaje %p', (porcentajeConcrecion, mensaje) => {
    expect(erroresDe(actualizarLogroSchema, { porcentajeConcrecion })).toEqual([
      ['porcentajeConcrecion', mensaje],
    ]);
  });

  test('falla si la descripción está vacía', () => {
    expect(erroresDe(actualizarLogroSchema, { descripcion: '  ' })).toEqual([
      ['descripcion', 'No puede estar vacío'],
    ]);
  });

  test('rechaza campos no declarados', () => {
    expect(actualizarLogroSchema.safeParse({ id: 'x' }).error.issues[0].code).toBe(
      'unrecognized_keys'
    );
  });
});
