import { describe, expect, test } from '@jest/globals';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';

const nuevaColaboradora = (extra = {}) => new Colaboradora({ nickname: 'superDev123', ...extra });

describe('Colaboradora', () => {
  test('arranca sin habilidades, pronombres, medios de contacto ni colaboraciones si no se indican', () => {
    const colaboradora = nuevaColaboradora();

    expect(colaboradora.habilidades).toEqual([]);
    expect(colaboradora.pronombres).toEqual([]);
    expect(colaboradora.mediosDeContacto).toEqual([]);
    expect(colaboradora.colaboraciones).toEqual([]);
  });

  describe('nombreVisible', () => {
    test('prioriza el nickname aunque también haya nombre y apellido', () => {
      const colaboradora = nuevaColaboradora({ nombre: 'Ana', apellido: 'Pérez' });

      expect(colaboradora.nombreVisible).toBe('superDev123');
    });

    test('arma "nombre apellido" cuando no hay nickname', () => {
      const colaboradora = new Colaboradora({ nombre: 'Ana', apellido: 'Pérez' });

      expect(colaboradora.nombreVisible).toBe('Ana Pérez');
    });

    test('no deja un espacio colgando cuando hay nombre pero no apellido', () => {
      const colaboradora = new Colaboradora({ nombre: 'Ana' });

      expect(colaboradora.nombreVisible).toBe('Ana');
    });
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colaboradora = nuevaColaboradora();

      colaboradora.asignarId(7);

      expect(colaboradora.id).toBe(7);
    });
  });

  describe('cargarColaboracion', () => {
    test('agrega la colaboración a la lista', () => {
      const colaboradora = nuevaColaboradora();
      const colaboracion = { id: 1 };

      colaboradora.cargarColaboracion(colaboracion);

      expect(colaboradora.colaboraciones).toEqual([colaboracion]);
    });

    test('conserva el orden de carga al agregar varias colaboraciones', () => {
      const colaboradora = nuevaColaboradora();
      const primera = { id: 1 };
      const segunda = { id: 2 };

      colaboradora.cargarColaboracion(primera);
      colaboradora.cargarColaboracion(segunda);

      expect(colaboradora.colaboraciones).toEqual([primera, segunda]);
    });
  });

  describe('puedeRecibirMensajes', () => {
    test('por defecto no acepta mensajes internos', () => {
      expect(nuevaColaboradora().puedeRecibirMensajes()).toBe(false);
    });

    test('acepta mensajes si se indicó al construirla', () => {
      const colaboradora = nuevaColaboradora({ aceptaMensajesInternos: true });

      expect(colaboradora.puedeRecibirMensajes()).toBe(true);
    });
  });

  describe('cambiarPreferenciaDeMensajes', () => {
    test('habilita los mensajes internos', () => {
      const colaboradora = nuevaColaboradora();

      colaboradora.cambiarPreferenciaDeMensajes(true);

      expect(colaboradora.puedeRecibirMensajes()).toBe(true);
    });

    test('deshabilita los mensajes internos', () => {
      const colaboradora = nuevaColaboradora({ aceptaMensajesInternos: true });

      colaboradora.cambiarPreferenciaDeMensajes(false);

      expect(colaboradora.puedeRecibirMensajes()).toBe(false);
    });
  });
});