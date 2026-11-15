import { describe, expect, test } from '@jest/globals';
import { Colectivo } from '../../src/domain/colectivo/colectivo.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Ayuda sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

describe('Colectivo', () => {
  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const colectivo = new Colectivo(datosColectivo());

      expect(colectivo.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(new Colectivo(datosColectivo()).id).not.toBe(new Colectivo(datosColectivo()).id);
    });
  });
});
