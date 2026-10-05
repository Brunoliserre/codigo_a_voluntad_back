import { describe, expect, test } from '@jest/globals';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';

describe('Colaboracion', () => {
  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colaboracion = new Colaboracion({
        proyecto: { id: 1 },
        colaboradora: { id: 1 },
      });

      colaboracion.asignarId(7);

      expect(colaboracion.id).toBe(7);
    });
  });
});
