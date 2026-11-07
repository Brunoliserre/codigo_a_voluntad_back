import { describe, expect, test } from '@jest/globals';
import * as colaboradoraDTO from '../../src/dtos/colaboradora.dto.js';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';
import { MedioDeContacto } from '../../src/domain/colaboradora/medio-de-contacto.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

const { EMAIL, WHATSAPP } = TipoMedioDeContacto;

const crearColaboradora = () =>
  new Colaboradora({
    id: '65f0a1b2-c3d4-4e5f-a607-182930000000',
    nickname: 'superDev123',
    mediosDeContacto: [
      new MedioDeContacto({ tipo: EMAIL, valor: 'superdev@mail.com' }),
      new MedioDeContacto({ tipo: WHATSAPP, valor: '+5491123324212' }),
    ],
  });

describe('colaboradora.dto', () => {
  test('informa el tipo de cada medio de contacto', () => {
    const dto = colaboradoraDTO.desde(crearColaboradora());

    expect(dto.mediosDeContacto).toEqual([{ tipo: EMAIL }, { tipo: WHATSAPP }]);
  });

  test('no filtra el valor de los medios de contacto en ninguna parte de la respuesta', () => {
    const json = JSON.stringify(colaboradoraDTO.desde(crearColaboradora()));

    expect(json).not.toContain('superdev@mail.com');
    expect(json).not.toContain('+5491123324212');
  });
});
