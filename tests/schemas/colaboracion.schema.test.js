import { describe, expect, test } from '@jest/globals';
import { crearColaboracionSchema } from '../../src/schemas/colaboracion.schema.js';

const datosColaboracion = (extra = {}) => ({ proyectoId: 1, colaboradoraId: 2, ...extra });

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearColaboracionSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearColaboracionSchema', () => {
  test('acepta un proyecto y una colaboradora', () => {
    expect(crearColaboracionSchema.parse(datosColaboracion())).toEqual(datosColaboracion());
  });

  test('falla si falta el proyecto', () => {
    expect(erroresDe(datosColaboracion({ proyectoId: undefined }))).toEqual([
      ['proyectoId', 'Es obligatorio'],
    ]);
  });

  test('falla si falta la colaboradora', () => {
    expect(erroresDe({ proyectoId: 1 })).toEqual([['colaboradoraId', 'Es obligatorio']]);
  });

  test('falla si un id no es un número', () => {
    expect(erroresDe(datosColaboracion({ proyectoId: '1' }))).toEqual([
      ['proyectoId', 'Debe ser un número'],
    ]);
  });

  test('falla si un id no es un entero mayor a 0', () => {
    expect(erroresDe(datosColaboracion({ colaboradoraId: 0 }))).toEqual([
      ['colaboradoraId', 'Debe ser mayor a 0'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['proyectoId', 'Es obligatorio'],
      ['colaboradoraId', 'Es obligatorio'],
    ]);
  });

  test.each([
    ['la fecha de inicio', { fechaInicio: '2026-01-01' }],
    ['su propio id', { id: 99 }],
  ])('rechaza que el cliente envíe %s, porque lo genera el sistema', (_caso, extra) => {
    const resultado = crearColaboracionSchema.safeParse(datosColaboracion(extra));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(Object.keys(extra));
  });
});
