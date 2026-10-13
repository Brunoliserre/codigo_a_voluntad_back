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
    id: '6ac8368eb9e0b812efcc0002',
    proyecto: new Proyecto({ id: '507f1f77bcf86cd799439011', titulo: 'Sistema de turnos' }),
    perfil: new Perfil({
      id: '507f191e810c19729de860ea',
      descripcion: 'Frontend',
      compromiso: new Compromiso({ unidad: 'HORAS_MENSUALES', cantidad: 5 }),
    }),
    colaboradora: new Colaboradora({
      id: '65f0a1b2c3d4e5f607182930',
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
      id: '65f0a1b2c3d4e5f607182930',
      nombreVisible: 'superDev123',
    });
    expect(JSON.stringify(dto)).not.toContain('superdev@mail.com');
  });

  test('una colaboración anónima no indica quién la realizó', () => {
    const dto = colaboracionDTO.desde(crearColaboracion(true));

    expect(dto.colaboradora).toBeNull();
  });
});
