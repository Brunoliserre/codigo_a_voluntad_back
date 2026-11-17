import { describe, expect, test } from '@jest/globals';
import { MensajeInterno } from '../../src/domain/mensajeria/mensaje-interno.js';
import { IntentoDeEnvio } from '../../src/domain/mensajeria/intento-de-envio.js';
import { EstadoDeEnvio } from '../../src/domain/mensajeria/estado-de-envio.js';
import { EstadoEntregaExterna } from '../../src/domain/mensajeria/estado-entrega-externa.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

const COLABORADORA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';

const nuevoMensaje = (extra = {}) =>
  new MensajeInterno({ colaboradoraId: COLABORADORA_ID, contenido: 'Hola, ¿te sumás?', ...extra });

describe('MensajeInterno', () => {
  test('arranca sin leer, con fecha y sin perfil si no se indican', () => {
    const mensaje = nuevoMensaje();

    expect(mensaje.leido).toBe(false);
    expect(mensaje.fecha).toBeInstanceOf(Date);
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

  describe('marcarNoLeido', () => {
    test('vuelve a dejar sin leer un mensaje leído', () => {
      const mensaje = nuevoMensaje();
      mensaje.marcarLeido();

      mensaje.marcarNoLeido();

      expect(mensaje.leido).toBe(false);
    });

    test('es idempotente: sobre uno sin leer lo deja sin leer', () => {
      const mensaje = nuevoMensaje();

      mensaje.marcarNoLeido();

      expect(mensaje.leido).toBe(false);
    });
  });

  describe('perteneceA', () => {
    test('es verdadero para su destinataria', () => {
      expect(nuevoMensaje().perteneceA(COLABORADORA_ID)).toBe(true);
    });

    test('es falso para cualquier otra colaboradora', () => {
      expect(nuevoMensaje().perteneceA('6ac8368e-b9e0-4b81-a2ef-ccffff000000')).toBe(false);
    });
  });

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const mensaje = nuevoMensaje();

      expect(mensaje.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(nuevoMensaje().id).not.toBe(nuevoMensaje().id);
    });
  });

  describe('entrega externa', () => {
    const intento = (estado, tipoMedio = TipoMedioDeContacto.EMAIL) =>
      new IntentoDeEnvio({ tipoMedio, estado });

    test('arranca sin intentos y sin entrega externa', () => {
      const mensaje = nuevoMensaje();

      expect(mensaje.intentosDeEnvio).toEqual([]);
      expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.NO_APLICA);
    });

    test('registrarIntento agrega el intento en orden', () => {
      const mensaje = nuevoMensaje();
      const primero = intento(EstadoDeEnvio.FALLIDO);
      const segundo = intento(EstadoDeEnvio.ENVIADO, TipoMedioDeContacto.SMS);

      mensaje.registrarIntento(primero);
      mensaje.registrarIntento(segundo);

      expect(mensaje.intentosDeEnvio).toEqual([primero, segundo]);
    });

    test('con un intento exitoso, la entrega externa fue ENVIADA', () => {
      const mensaje = nuevoMensaje();
      mensaje.registrarIntento(intento(EstadoDeEnvio.ENVIADO));

      expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.ENVIADA);
    });

    test('con una falla seguida de un éxito (fallback), la entrega externa fue ENVIADA', () => {
      const mensaje = nuevoMensaje();
      mensaje.registrarIntento(intento(EstadoDeEnvio.FALLIDO));
      mensaje.registrarIntento(intento(EstadoDeEnvio.ENVIADO, TipoMedioDeContacto.WHATSAPP));

      expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.ENVIADA);
    });

    test('si fallaron todos los intentos, la entrega externa fue FALLIDA', () => {
      const mensaje = nuevoMensaje();
      mensaje.registrarIntento(intento(EstadoDeEnvio.FALLIDO));
      mensaje.registrarIntento(intento(EstadoDeEnvio.FALLIDO, TipoMedioDeContacto.SMS));

      expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.FALLIDA);
    });
  });
});
