import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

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
  test('crea una colaboradora con los datos indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.id).toBe(1);
    expect(colaboradora.nickname).toBe('superDev123');
    expect(colaboradora.habilidades).toEqual([]);
  });

  test('permite registrarse con nombre y apellido en lugar de nickname', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: undefined, nombre: 'Pepe', apellido: 'Lui' })
    );

    expect(colaboradora.nombre).toBe('Pepe');
    expect(colaboradora.nickname).toBeNull();
  });

  test('asocia las habilidades indicadas por id', async () => {
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });

    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ habilidadIds: [react.id] })
    );

    expect(colaboradora.habilidades).toEqual([react]);
  });

  test('falla si alguna habilidad indicada no existe', async () => {
    await expect(
      colaboradoraService.crearColaboradora(datosColaboradora({ habilidadIds: [99] }))
    ).rejects.toThrow(DatosInvalidosError);
  });

  test('construye los pronombres indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ pronombres: [{ pronombre: 'EL' }] })
    );

    expect(colaboradora.pronombres).toHaveLength(1);
    expect(colaboradora.pronombres[0].pronombre).toBe('EL');
  });
});

describe('obtenerColaboradora', () => {
  test('devuelve la colaboradora creada', async () => {
    const creada = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(await colaboradoraService.obtenerColaboradora(creada.id)).toBe(creada);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colaboradoraService.obtenerColaboradora(99)).rejects.toThrow(NotFoundError);
  });
});

describe('listarColaboradoras', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await colaboradoraService.listarColaboradoras()).toEqual([]);
  });

  test('devuelve todas las colaboradoras creadas', async () => {
    await colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'unoA' }));
    await colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'dosB' }));

    const colaboradoras = await colaboradoraService.listarColaboradoras();

    expect(colaboradoras).toHaveLength(2);
    expect(colaboradoras.map((c) => c.nickname)).toEqual(['unoA', 'dosB']);
  });
});
