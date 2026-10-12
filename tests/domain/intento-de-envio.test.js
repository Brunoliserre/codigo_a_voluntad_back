import { describe, expect, test } from '@jest/globals';
import { IntentoDeEnvio } from '../../src/domain/mensajeria/intento-de-envio.js';
import { EstadoDeEnvio } from '../../src/domain/mensajeria/estado-de-envio.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

const nuevoIntento = (extra = {}) =>
  new IntentoDeEnvio({
    tipoMedio: TipoMedioDeContacto.EMAIL,
    estado: EstadoDeEnvio.ENVIADO,
    ...extra,
  });

describe('IntentoDeEnvio', () => {
  test('tiene fecha por defecto', () => {
    expect(nuevoIntento().fecha).toBeInstanceOf(Date);
  });

  test('respeta la fecha indicada', () => {
    const fecha = new Date('2026-01-01');

    expect(nuevoIntento({ fecha }).fecha).toBe(fecha);
  });

  describe('fueExitoso', () => {
    test('es verdadero si se envió', () => {
      expect(nuevoIntento({ estado: EstadoDeEnvio.ENVIADO }).fueExitoso()).toBe(true);
    });

    test('es falso si falló', () => {
      expect(nuevoIntento({ estado: EstadoDeEnvio.FALLIDO }).fueExitoso()).toBe(false);
    });
  });

  test('guarda solo el tipo de medio: no tiene ninguna propiedad con el valor del contacto', () => {
    expect(Object.keys(nuevoIntento()).sort()).toEqual(['estado', 'fecha', 'tipoMedio']);
  });
});
