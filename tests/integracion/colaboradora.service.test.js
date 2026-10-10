import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368eb9e0b812efccffff';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  mediosDeContacto: [{ tipo: 'EMAIL', valor: 'devanonima@mail.com' }],
  ...extra,
});

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

describe('crearColaboradora', () => {
  test('crea una colaboradora con los datos indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.id).toMatch(/^[0-9a-f]{24}$/);
    expect(colaboradora.nickname).toBe('superDev123');
    expect(colaboradora.habilidades).toEqual([]);
  });

  test('permite registrarse con nombre y apellido en lugar de nickname', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: undefined, nombre: 'Pepe', apellido: 'Lui' })
    );

    expect(colaboradora.nombre).toBe('Pepe');
    expect(colaboradora.nombreVisible).toBe('Pepe Lui');
  });

  test('guarda los medios de contacto indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.mediosDeContacto).toHaveLength(1);
    expect(colaboradora.mediosDeContacto[0].tipo).toBe('EMAIL');
    expect(colaboradora.mediosDeContacto[0].valor).toBe('devanonima@mail.com');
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
      colaboradoraService.crearColaboradora(datosColaboradora({ habilidadIds: [ID_INEXISTENTE] }))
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

    expect(await colaboradoraService.obtenerColaboradora(creada.id)).toEqual(creada);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colaboradoraService.obtenerColaboradora(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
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
    expect(colaboradoras.map((c) => c.nickname).sort()).toEqual(['dosB', 'unoA']);
  });
});
