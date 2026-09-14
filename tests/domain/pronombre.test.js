import { describe, expect, test } from '@jest/globals';
import { Pronombre } from '../../src/domain/colaboradora/pronombre.js';
import { TipoPronombre } from '../../src/domain/colaboradora/tipo-pronombre.js';

describe('Pronombre', () => {
  describe('esOtroPronombre', () => {
    test('devuelve true cuando el pronombre es OTRO', () => {
      const pronombre = new Pronombre({ pronombre: TipoPronombre.OTRO, otroPronombre: 'Elle' });

      expect(pronombre.esOtroPronombre()).toBe(true);
    });

    test('devuelve false para un pronombre predefinido', () => {
      const pronombre = new Pronombre({ pronombre: TipoPronombre.ELLA });

      expect(pronombre.esOtroPronombre()).toBe(false);
    });
  });

  test('otroPronombre es null si no se indica', () => {
    const pronombre = new Pronombre({ pronombre: TipoPronombre.EL });

    expect(pronombre.otroPronombre).toBeNull();
  });
});
