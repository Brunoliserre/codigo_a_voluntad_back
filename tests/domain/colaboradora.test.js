import { describe, expect, test } from '@jest/globals';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';

describe('Colaboradora', () => {
  test('arranca sin habilidades, pronombres ni colaboraciones si no se indican', () => {
    const colaboradora = new Colaboradora({
      nickname: 'superDev123',
      datoContacto: 'dev@mail.com',
    });

    expect(colaboradora.habilidades).toEqual([]);
    expect(colaboradora.pronombres).toEqual([]);
    expect(colaboradora.colaboraciones).toEqual([]);
  });

  describe('nombreVisible', () => {
    test('prioriza el nickname aunque también haya nombre y apellido', () => {
      const colaboradora = new Colaboradora({
        nickname: 'superDev123',
        nombre: 'Ana',
        apellido: 'Pérez',
        datoContacto: 'ana@mail.com',
      });

      expect(colaboradora.nombreVisible).toBe('superDev123');
    });

    test('arma "nombre apellido" cuando no hay nickname', () => {
      const colaboradora = new Colaboradora({
        nombre: 'Ana',
        apellido: 'Pérez',
        datoContacto: 'ana@mail.com',
      });

      expect(colaboradora.nombreVisible).toBe('Ana Pérez');
    });

    test('no deja un espacio colgando cuando hay nombre pero no apellido', () => {
      const colaboradora = new Colaboradora({
        nombre: 'Ana',
        datoContacto: 'ana@mail.com',
      });

      expect(colaboradora.nombreVisible).toBe('Ana');
    });
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colaboradora = new Colaboradora({
        nickname: 'superDev123',
        datoContacto: 'dev@mail.com',
      });

      colaboradora.asignarId(7);

      expect(colaboradora.id).toBe(7);
    });
  });

  describe('cargarColaboracion', () => {
    test('agrega la colaboración a la lista', () => {
      const colaboradora = new Colaboradora({
        nickname: 'superDev123',
        datoContacto: 'dev@mail.com',
      });
      const colaboracion = { id: 1 };

      colaboradora.cargarColaboracion(colaboracion);

      expect(colaboradora.colaboraciones).toEqual([colaboracion]);
    });

    test('conserva el orden de carga al agregar varias colaboraciones', () => {
      const colaboradora = new Colaboradora({
        nickname: 'superDev123',
        datoContacto: 'dev@mail.com',
      });
      const primera = { id: 1 };
      const segunda = { id: 2 };

      colaboradora.cargarColaboracion(primera);
      colaboradora.cargarColaboracion(segunda);

      expect(colaboradora.colaboraciones).toEqual([primera, segunda]);
    });
  });
});
