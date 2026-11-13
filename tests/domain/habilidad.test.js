import { describe, expect, test } from '@jest/globals';
import { Habilidad } from '../../src/domain/habilidad/habilidad.js';

const nuevaHabilidad = () =>
  new Habilidad({
    titulo: 'Desarrollo Web React',
    codigo: 'desarrollo_web_react',
    descripcion: 'React',
  });

describe('Habilidad', () => {
  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const habilidad = nuevaHabilidad();

      expect(habilidad.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(nuevaHabilidad().id).not.toBe(nuevaHabilidad().id);
    });
  });
});
