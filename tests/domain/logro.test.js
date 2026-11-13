import { describe, expect, test } from '@jest/globals';
import { Logro } from '../../src/domain/proyecto/logro.js';

const nuevoLogro = (extra = {}) =>
  new Logro({ descripcion: 'Primera versión en producción', porcentajeConcrecion: 40, ...extra });

describe('Logro', () => {
  test('guarda la descripción y el porcentaje indicados', () => {
    const logro = nuevoLogro();

    expect(logro.descripcion).toBe('Primera versión en producción');
    expect(logro.porcentajeConcrecion).toBe(40);
  });

  test('toma la fecha actual si no se indica una', () => {
    expect(nuevoLogro().fecha).toBeInstanceOf(Date);
  });

  test('conserva la fecha indicada (ej: datos de seed)', () => {
    const fecha = new Date('2026-03-01');

    expect(nuevoLogro({ fecha }).fecha).toBe(fecha);
  });

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const logro = nuevoLogro();

      expect(logro.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(nuevoLogro().id).not.toBe(nuevoLogro().id);
    });
  });

  describe('cambios', () => {
    test('cambiarDescripcion reemplaza la descripción', () => {
      const logro = nuevoLogro();

      logro.cambiarDescripcion('Prototipo validado');

      expect(logro.descripcion).toBe('Prototipo validado');
    });

    test('cambiarPorcentajeConcrecion reemplaza el porcentaje', () => {
      const logro = nuevoLogro();

      logro.cambiarPorcentajeConcrecion(75);

      expect(logro.porcentajeConcrecion).toBe(75);
    });

    test('cambiarFecha reemplaza la fecha', () => {
      const logro = nuevoLogro();
      const fecha = new Date('2026-10-01');

      logro.cambiarFecha(fecha);

      expect(logro.fecha).toBe(fecha);
    });
  });
});
