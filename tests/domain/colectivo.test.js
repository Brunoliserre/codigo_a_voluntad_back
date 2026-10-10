import { describe, expect, test } from '@jest/globals';
import { Colectivo } from '../../src/domain/colectivo/colectivo.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Ayuda sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

describe('Colectivo', () => {
  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colectivo = new Colectivo(datosColectivo());

      colectivo.asignarId(7);

      expect(colectivo.id).toBe(7);
    });
  });
});
