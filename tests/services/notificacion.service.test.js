import { jest, beforeEach, afterEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/notificadores/index.js', () => ({
  notificadorPara: jest.fn(),
}));

const { notificadorPara } = await import('../../src/notificadores/index.js');
const notificacionService = await import('../../src/services/notificacion.service.js');

const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { MedioDeContacto } = await import('../../src/domain/colaboradora/medio-de-contacto.js');
const { TipoMedioDeContacto } =
  await import('../../src/domain/colaboradora/tipo-medio-de-contacto.js');
const { MensajeInterno } = await import('../../src/domain/mensajeria/mensaje-interno.js');
const { EstadoDeEnvio } = await import('../../src/domain/mensajeria/estado-de-envio.js');
const { EstadoEntregaExterna } =
  await import('../../src/domain/mensajeria/estado-entrega-externa.js');
const { ServicioExternoError } = await import('../../src/errors/ServicioExternoError.js');

const { EMAIL, WHATSAPP, SMS } = TipoMedioDeContacto;

const email = new MedioDeContacto({ tipo: EMAIL, valor: 'ana@mail.com' });
const whatsapp = new MedioDeContacto({ tipo: WHATSAPP, valor: '+5491123324212' });
const sms = new MedioDeContacto({ tipo: SMS, valor: '+5491100000000' });

const crearColaboradora = (extra = {}) =>
  new Colaboradora({ nickname: 'ana', mediosDeContacto: [email, whatsapp, sms], ...extra });

const crearMensaje = () => new MensajeInterno({ contenido: 'Hola, ¿te sumás?' });

let notificadores;
let warn;

beforeEach(() => {
  jest.resetAllMocks();
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  notificadores = {
    [EMAIL]: { enviar: jest.fn().mockResolvedValue(undefined) },
    [WHATSAPP]: { enviar: jest.fn().mockResolvedValue(undefined) },
    [SMS]: { enviar: jest.fn().mockResolvedValue(undefined) },
  };
  notificadorPara.mockImplementation((tipo) => notificadores[tipo]);
});

afterEach(() => {
  warn.mockRestore();
});

const resumen = (mensaje) => mensaje.intentosDeEnvio.map((i) => [i.tipoMedio, i.estado]);

describe('replicarPorMedioExterno', () => {
  test('si el primer medio funciona, registra un intento y no prueba los demás', async () => {
    const mensaje = crearMensaje();

    const estado = await notificacionService.replicarPorMedioExterno(crearColaboradora(), mensaje);

    expect(estado).toBe(EstadoEntregaExterna.ENVIADA);
    expect(resumen(mensaje)).toEqual([[EMAIL, EstadoDeEnvio.ENVIADO]]);
    expect(notificadores[EMAIL].enviar).toHaveBeenCalledTimes(1);
    expect(notificadores[WHATSAPP].enviar).not.toHaveBeenCalled();
    expect(notificadores[SMS].enviar).not.toHaveBeenCalled();
  });

  test('si el primero falla, prueba el siguiente (fallback)', async () => {
    notificadores[EMAIL].enviar.mockRejectedValue(new ServicioExternoError('cayó'));
    const mensaje = crearMensaje();

    const estado = await notificacionService.replicarPorMedioExterno(crearColaboradora(), mensaje);

    expect(estado).toBe(EstadoEntregaExterna.ENVIADA);
    expect(resumen(mensaje)).toEqual([
      [EMAIL, EstadoDeEnvio.FALLIDO],
      [WHATSAPP, EstadoDeEnvio.ENVIADO],
    ]);
    expect(notificadores[SMS].enviar).not.toHaveBeenCalled();
  });

  test('si fallan todos, registra todos los intentos, no lanza y el estado es FALLIDA', async () => {
    Object.values(notificadores).forEach((n) => n.enviar.mockRejectedValue(new Error('cayó')));
    const mensaje = crearMensaje();

    const estado = await notificacionService.replicarPorMedioExterno(crearColaboradora(), mensaje);

    expect(estado).toBe(EstadoEntregaExterna.FALLIDA);
    expect(resumen(mensaje)).toEqual([
      [EMAIL, EstadoDeEnvio.FALLIDO],
      [WHATSAPP, EstadoDeEnvio.FALLIDO],
      [SMS, EstadoDeEnvio.FALLIDO],
    ]);
  });

  test('sin medios no intenta nada y el estado es NO_APLICA', async () => {
    const mensaje = crearMensaje();

    const estado = await notificacionService.replicarPorMedioExterno(
      crearColaboradora({ mediosDeContacto: [] }),
      mensaje
    );

    expect(estado).toBe(EstadoEntregaExterna.NO_APLICA);
    expect(mensaje.intentosDeEnvio).toEqual([]);
    expect(notificadorPara).not.toHaveBeenCalled();
  });

  test('empieza por el medio preferido', async () => {
    const mensaje = crearMensaje();

    await notificacionService.replicarPorMedioExterno(
      crearColaboradora({ medioPreferido: SMS }),
      mensaje
    );

    expect(resumen(mensaje)).toEqual([[SMS, EstadoDeEnvio.ENVIADO]]);
    expect(notificadores[EMAIL].enviar).not.toHaveBeenCalled();
  });

  test('si falla el preferido, sigue por la prioridad fija', async () => {
    notificadores[SMS].enviar.mockRejectedValue(new Error('cayó'));
    const mensaje = crearMensaje();

    await notificacionService.replicarPorMedioExterno(
      crearColaboradora({ medioPreferido: SMS }),
      mensaje
    );

    expect(resumen(mensaje)).toEqual([
      [SMS, EstadoDeEnvio.FALLIDO],
      [EMAIL, EstadoDeEnvio.ENVIADO],
    ]);
  });

  test('le pasa al notificador el medio completo y el texto del mensaje', async () => {
    await notificacionService.replicarPorMedioExterno(crearColaboradora(), crearMensaje());

    expect(notificadores[EMAIL].enviar).toHaveBeenCalledWith({
      medio: email,
      texto: 'Hola, ¿te sumás?',
    });
  });

  test('un tipo sin notificador cuenta como intento fallido y sigue con el próximo', async () => {
    notificadorPara.mockImplementation((tipo) =>
      tipo === EMAIL ? undefined : notificadores[tipo]
    );
    const mensaje = crearMensaje();

    const estado = await notificacionService.replicarPorMedioExterno(crearColaboradora(), mensaje);

    expect(estado).toBe(EstadoEntregaExterna.ENVIADA);
    expect(resumen(mensaje)).toEqual([
      [EMAIL, EstadoDeEnvio.FALLIDO],
      [WHATSAPP, EstadoDeEnvio.ENVIADO],
    ]);
  });

  test('avisa por consola cada fallo sin incluir el contacto', async () => {
    notificadores[EMAIL].enviar.mockRejectedValue(new ServicioExternoError('cayó'));

    await notificacionService.replicarPorMedioExterno(crearColaboradora(), crearMensaje());

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('EMAIL');
    expect(warn.mock.calls[0][0]).not.toContain('ana@mail.com');
  });
});
