import { describe, expect, test } from '@jest/globals';
import { notificadorPara } from '../../src/notificadores/index.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

describe('registro de notificadores', () => {
  test.each(Object.values(TipoMedioDeContacto))('hay un notificador para %s', (tipo) => {
    const notificador = notificadorPara(tipo);

    expect(notificador.tipo).toBe(tipo);
    expect(notificador.enviar).toBeInstanceOf(Function);
  });

  test('para un tipo desconocido devuelve undefined', () => {
    expect(notificadorPara('PALOMA_MENSAJERA')).toBeUndefined();
  });
});
