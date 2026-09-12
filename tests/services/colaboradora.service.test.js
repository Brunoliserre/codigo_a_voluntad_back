import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  datoContacto: 'devanonima@mail.com',
  ...extra,
});

beforeEach(() => {
  colaboradorasRepo._reset();
  habilidadesRepo._reset();
});

describe('crearColaboradora', () => {
  test('crea una colaboradora con los datos indicados', () => {
    const colaboradora = colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.id).toBe(1);
    expect(colaboradora.nickname).toBe('superDev123');
    expect(colaboradora.habilidades).toEqual([]);
  });

  test('permite registrarse con nombre y apellido en lugar de nickname', () => {
    const colaboradora = colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: undefined, nombre: 'Pepe', apellido: 'Lui' })
    );

    expect(colaboradora.nombre).toBe('Pepe');
    expect(colaboradora.nickname).toBeNull();
  });

  test('falla si no se indica ni nickname ni nombre', () => {
    expect(() =>
      colaboradoraService.crearColaboradora(datosColaboradora({ nickname: undefined }))
    ).toThrow(DatosInvalidosError);
  });

  test('falla si no se indica el dato de contacto', () => {
    expect(() =>
      colaboradoraService.crearColaboradora(datosColaboradora({ datoContacto: undefined }))
    ).toThrow(DatosInvalidosError);
  });

  test('asocia las habilidades indicadas por id', () => {
    const react = habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });

    const colaboradora = colaboradoraService.crearColaboradora(
      datosColaboradora({ habilidadIds: [react.id] })
    );

    expect(colaboradora.habilidades).toEqual([react]);
  });

  test('construye los pronombres indicados', () => {
    const colaboradora = colaboradoraService.crearColaboradora(
      datosColaboradora({ pronombres: [{ pronombre: 'EL' }] })
    );

    expect(colaboradora.pronombres).toHaveLength(1);
    expect(colaboradora.pronombres[0].pronombre).toBe('EL');
  });
});

describe('obtenerColaboradora', () => {
  test('devuelve la colaboradora creada', () => {
    const creada = colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradoraService.obtenerColaboradora(creada.id)).toBe(creada);
  });

  test('lanza NotFoundError si no existe', () => {
    expect(() => colaboradoraService.obtenerColaboradora(99)).toThrow(NotFoundError);
  });
});

describe('listarColaboradoras', () => {
  test('devuelve lista vacía cuando no hay ninguna', () => {
    expect(colaboradoraService.listarColaboradoras()).toEqual([]);
  });

  test('devuelve todas las colaboradoras creadas', () => {
    colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'unoA' }));
    colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'dosB' }));

    const colaboradoras = colaboradoraService.listarColaboradoras();

    expect(colaboradoras).toHaveLength(2);
    expect(colaboradoras.map((c) => c.nickname)).toEqual(['unoA', 'dosB']);
  });
});
