import { describe, expect, test } from '@jest/globals';
import { MensajeInterno } from '../../src/domain/mensajeria/mensaje-interno.js';

const COLABORADORA_ID = '65f0a1b2c3d4e5f607182930';

const nuevoMensaje = (extra = {}) =>
  new MensajeInterno({ colaboradoraId: COLABORADORA_ID, contenido: 'Hola, ¿te sumás?', ...extra });

describe('MensajeInterno', () => {
  test('arranca sin leer, con fecha y sin id si no se indican', () => {
    const mensaje = nuevoMensaje();

    expect(mensaje.leido).toBe(false);
    expect(mensaje.fecha).toBeInstanceOf(Date);
    expect(mensaje.id).toBeNull();
    expect(mensaje.perfilId).toBeNull();
  });

  describe('marcarLeido', () => {
    test('marca el mensaje como leído', () => {
      const mensaje = nuevoMensaje();

      mensaje.marcarLeido();

      expect(mensaje.leido).toBe(true);
    });

    test('es idempotente: marcar dos veces lo deja leído', () => {
      const mensaje = nuevoMensaje();

      mensaje.marcarLeido();
      mensaje.marcarLeido();

      expect(mensaje.leido).toBe(true);
    });
  });

  describe('perteneceA', () => {
    test('es verdadero para su destinataria', () => {
      expect(nuevoMensaje().perteneceA(COLABORADORA_ID)).toBe(true);
    });

    test('es falso para cualquier otra colaboradora', () => {
      expect(nuevoMensaje().perteneceA('6ac8368eb9e0b812efccffff')).toBe(false);
    });
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const mensaje = nuevoMensaje();

      mensaje.asignarId('507f1f77bcf86cd799439011');

      expect(mensaje.id).toBe('507f1f77bcf86cd799439011');
    });
  });
});
