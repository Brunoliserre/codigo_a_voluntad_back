import { describe, expect, test } from '@jest/globals';
import { idParamsSchema } from '../../src/schemas/id.schema.js';

describe('idParamsSchema', () => {
  test('convierte el id de la URL (string) a número', () => {
    expect(idParamsSchema.parse({ id: '5' })).toEqual({ id: 5 });
  });

  test.each([
    ['un texto', { id: 'abc' }, 'Debe ser un número'],
    ['un id ausente', {}, 'Debe ser un número'],
    ['un decimal', { id: '1.5' }, 'Debe ser un número entero'],
    ['cero', { id: '0' }, 'Debe ser mayor a 0'],
    ['un negativo', { id: '-3' }, 'Debe ser mayor a 0'],
  ])('rechaza %s', (_caso, params, mensaje) => {
    const resultado = idParamsSchema.safeParse(params);

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].path).toEqual(['id']);
    expect(resultado.error.issues[0].message).toBe(mensaje);
  });
});
