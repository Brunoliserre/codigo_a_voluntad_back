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

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const colaboracion = nuevaColaboracion();

      expect(colaboracion.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    test('cada instancia tiene un id distinto', () => {
      expect((nuevaColaboracion()).id).not.toBe((nuevaColaboracion()).id);
    });
  });
});