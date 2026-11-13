import { describe, expect, test } from '@jest/globals';
import { idParamsSchema } from '../../src/schemas/id.schema.js';

describe('idParamsSchema', () => {
  test('acepta un id de dominio (UUID)', () => {
    const validId = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';
    expect(idParamsSchema.parse({ id: validId })).toEqual({ id: validId });
  });

  test.each([
    ['un id demasiado corto', { id: 'abc' }, 'Debe ser un id válido'],
    [
      'un id demasiado largo',
      { id: '6ac8368e-b9e0-4b81-a2ef-ccffff000000abc' },
      'Debe ser un id válido',
    ],
    [
      'caracteres no hexadecimales',
      { id: '6ac8368e-b9e0-4b81-a2ef-ccffff0000zz' },
      'Debe ser un id válido',
    ],
    ['un _id de Mongo (ObjectId)', { id: '6ac8368eb9e0b812efccffff' }, 'Debe ser un id válido'],
    ['un id numérico simple', { id: '5' }, 'Debe ser un id válido'],
    ['un id ausente', {}, 'Es obligatorio'],
  ])('rechaza %s', (_caso, params, mensaje) => {
    const resultado = idParamsSchema.safeParse(params);

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].path).toEqual(['id']);
    expect(resultado.error.issues[0].message).toBe(mensaje);
  });
});
