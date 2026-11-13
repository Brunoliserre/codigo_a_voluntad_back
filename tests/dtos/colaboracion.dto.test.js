import { describe, expect, test } from '@jest/globals';
import * as colaboracionDTO from '../../src/dtos/colaboracion.dto.js';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';
import { MedioDeContacto } from '../../src/domain/colaboradora/medio-de-contacto.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Perfil } from '../../src/domain/perfil/perfil.js';
import { Compromiso } from '../../src/domain/compromiso/compromiso.js';

const crearColaboracion = (anonima) =>
  new Colaboracion({
    id: '6ac8368e-b9e0-4b81-a2ef-cc0002000000',
    proyecto: new Proyecto({
      id: '507f1f77-bcf8-46cd-a799-439011000000',
      titulo: 'Sistema de turnos',
    }),
    perfil: new Perfil({
      id: '507f191e-810c-4197-a29d-e860ea000000',
      descripcion: 'Frontend',
      compromiso: new Compromiso({ unidad: 'HORAS_MENSUALES', cantidad: 5 }),
    }),
    colaboradora: new Colaboradora({
      id: '65f0a1b2-c3d4-4e5f-a607-182930000000',
      nickname: 'superDev123',
      mediosDeContacto: [
        new MedioDeContacto({ tipo: TipoMedioDeContacto.EMAIL, valor: 'superdev@mail.com' }),
      ],
    }),
    anonima,
  });

describe('colaboracion.dto', () => {
  test('una colaboración pública muestra quién es, sin sus medios de contacto', () => {
    const dto = colaboracionDTO.desde(crearColaboracion(false));

    expect(dto.colaboradora).toEqual({
      id: '65f0a1b2-c3d4-4e5f-a607-182930000000',
      nombreVisible: 'superDev123',
    });
    expect(JSON.stringify(dto)).not.toContain('superdev@mail.com');
  });

  test('una colaboración anónima no indica quién la realizó', () => {
    const dto = colaboracionDTO.desde(crearColaboracion(true));

    expect(dto.colaboradora).toBeNull();
  });
});

describe('colaboracion.dto vista pública', () => {
  const finalizada = (anonima) => {
    const colaboracion = crearColaboracion(anonima);
    colaboracion.aceptar();
    colaboracion.finalizar({ origen: 'COLECTIVO', motivo: 'No cumplió con lo acordado' });
    return colaboracion;
  };

  test('no incluye el motivo ni el origen de la baja', () => {
    const publica = colaboracionDTO.desdePublica(finalizada(false));

    expect(publica).not.toHaveProperty('motivoBaja');
    expect(publica).not.toHaveProperty('bajaPor');
    expect(publica).toMatchObject({
      estado: 'FINALIZADA',
      colaboradora: { nombreVisible: 'superDev123' },
    });
  });

  test('una anónima sigue sin decir quién la hizo', () => {
    expect(colaboracionDTO.desdePublica(finalizada(true)).colaboradora).toBeNull();
  });

  test('la vista completa (la de las partes) sí trae el motivo y el origen', () => {
    expect(colaboracionDTO.desde(finalizada(false))).toMatchObject({
      motivoBaja: 'No cumplió con lo acordado',
      bajaPor: 'COLECTIVO',
    });
  });
});
