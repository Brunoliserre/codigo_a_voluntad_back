import { describe, expect, test } from '@jest/globals';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';

const proyecto = { id: 1, titulo: 'Sitio web institucional' };
const perfil = { id: 1, descripcion: 'Tester' };
const colaboradora = { id: 1, nickname: 'superDev123' };

const nuevaColaboracion = (extra = {}) =>
  new Colaboracion({ proyecto, perfil, colaboradora, ...extra });

describe('Colaboracion', () => {
  test('guarda el proyecto, el perfil y la colaboradora indicados', () => {
    const colaboracion = nuevaColaboracion();

    expect(colaboracion.proyecto).toBe(proyecto);
    expect(colaboracion.perfil).toBe(perfil);
    expect(colaboracion.colaboradora).toBe(colaboradora);
  });

  test('es pública por defecto', () => {
    expect(nuevaColaboracion().anonima).toBe(false);
  });

  test('puede registrarse como anónima', () => {
    expect(nuevaColaboracion({ anonima: true }).anonima).toBe(true);
  });

  test('toma la fecha actual si no se indica una', () => {
    expect(nuevaColaboracion().fechaInicio).toBeInstanceOf(Date);
  });

  test('conserva la fecha indicada (ej: datos de seed)', () => {
    const fechaInicio = new Date('2026-03-01');

    expect(nuevaColaboracion({ fechaInicio }).fechaInicio).toBe(fechaInicio);
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colaboracion = nuevaColaboracion();

      colaboracion.asignarId(7);

      expect(colaboracion.id).toBe(7);
    });
  });
});