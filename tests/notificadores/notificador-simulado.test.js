import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import {
  crearNotificadorSimulado,
  enmascarar,
} from '../../src/notificadores/notificador-simulado.js';
import { MedioDeContacto } from '../../src/domain/colaboradora/medio-de-contacto.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';
import { ServicioExternoError } from '../../src/errors/ServicioExternoError.js';

const medio = new MedioDeContacto({ tipo: TipoMedioDeContacto.EMAIL, valor: 'ana@mail.com' });
const envio = { medio, texto: 'Hola, ¿te sumás?' };
const notificadorDeEmail = () => crearNotificadorSimulado(TipoMedioDeContacto.EMAIL);

let log;
const fallanOriginal = process.env.NOTIFICADOR_FALLAN;

beforeEach(() => {
  delete process.env.NOTIFICADOR_FALLAN;
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
  if (fallanOriginal === undefined) delete process.env.NOTIFICADOR_FALLAN;
  else process.env.NOTIFICADOR_FALLAN = fallanOriginal;
});

describe('enmascarar', () => {
  test('de un email deja la primera letra del usuario y el dominio', () => {
    expect(enmascarar('ana@mail.com')).toBe('a***@mail.com');
  });

  test('de un teléfono deja solo los últimos tres dígitos', () => {
    expect(enmascarar('+5491123324212')).toBe('***212');
  });

  test('de un valor corto no rompe', () => {
    expect(enmascarar('12')).toBe('***12');
  });
});

describe('notificador simulado', () => {
  test('guarda su tipo', () => {
    expect(notificadorDeEmail().tipo).toBe(TipoMedioDeContacto.EMAIL);
  });

  test('envía sin error y loguea el contacto enmascarado', async () => {
    await expect(notificadorDeEmail().enviar(envio)).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledTimes(1);
    const mensaje = log.mock.calls[0][0];
    expect(mensaje).toContain('EMAIL');
    expect(mensaje).toContain('a***@mail.com');
    expect(mensaje).not.toContain('ana@mail.com');
  });

  test('no loguea el texto del mensaje, solo su largo', async () => {
    await notificadorDeEmail().enviar(envio);

    const mensaje = log.mock.calls[0][0];
    expect(mensaje).not.toContain('te sumás');
    expect(mensaje).toContain(`${envio.texto.length} caracteres`);
  });

  test('falla con ServicioExternoError si su tipo está en NOTIFICADOR_FALLAN', async () => {
    process.env.NOTIFICADOR_FALLAN = 'EMAIL';

    await expect(notificadorDeEmail().enviar(envio)).rejects.toThrow(ServicioExternoError);
    expect(log).not.toHaveBeenCalled();
  });

  test('ignora mayúsculas, minúsculas y espacios en la variable', async () => {
    process.env.NOTIFICADOR_FALLAN = ' sms , email ';

    await expect(notificadorDeEmail().enviar(envio)).rejects.toThrow(ServicioExternoError);
  });

  test('no falla si en la variable solo hay otros tipos', async () => {
    process.env.NOTIFICADOR_FALLAN = 'SMS,WHATSAPP';

    await expect(notificadorDeEmail().enviar(envio)).resolves.toBeUndefined();
  });

  test('no falla si la variable está vacía', async () => {
    process.env.NOTIFICADOR_FALLAN = '';

    await expect(notificadorDeEmail().enviar(envio)).resolves.toBeUndefined();
  });

  test('lee la variable en cada envío, no una sola vez', async () => {
    const notificador = notificadorDeEmail();

    await expect(notificador.enviar(envio)).resolves.toBeUndefined();

    process.env.NOTIFICADOR_FALLAN = 'EMAIL';
    await expect(notificador.enviar(envio)).rejects.toThrow(ServicioExternoError);

    delete process.env.NOTIFICADOR_FALLAN;
    await expect(notificador.enviar(envio)).resolves.toBeUndefined();
  });
});
