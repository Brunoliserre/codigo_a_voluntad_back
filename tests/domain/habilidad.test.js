import { describe, expect, test } from '@jest/globals';
import { Habilidad } from '../../src/domain/habilidad/habilidad.js';

describe('Habilidad', () => {
  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const habilidad = new Habilidad({
        titulo: 'Desarrollo Web React',
        codigo: 'desarrollo_web_react',
        descripcion: 'React',
      });

      habilidad.asignarId(7);

      expect(habilidad.id).toBe(7);
    });
  });
});
