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

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const logro = nuevoLogro();

      logro.asignarId(3);

      expect(logro.id).toBe(3);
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
