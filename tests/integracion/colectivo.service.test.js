import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colectivoService from '../../src/services/colectivo.service.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368eb9e0b812efccffff';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

describe('crearColectivo', () => {
  test('crea un colectivo con los datos indicados', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(colectivo.id).toMatch(/^[0-9a-f]{24}$/);
    expect(colectivo.nombre).toBe('Almas Caritativas');
  });

  test('obtengo el colectivo por id', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(await colectivoService.obtenerColectivo(colectivo.id)).toEqual(colectivo);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colectivoService.obtenerColectivo(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });

  test('el error se informa como Promise rechazada y no como excepción síncrona', () => {
    let resultado;

    expect(() => {
      resultado = colectivoService.obtenerColectivo(ID_INEXISTENTE);
    }).not.toThrow();
    expect(resultado).toBeInstanceOf(Promise);

    return expect(resultado).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('listarColectivos', () => {
  test('devuelve lista vacía cuando no hay ninguno', async () => {
    expect(await colectivoService.listarColectivos()).toEqual([]);
  });

  test('devuelve todos los colectivos creados', async () => {
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'A' }));
    await colectivoService.crearColectivo(
      datosColectivo({ nombre: 'B', tipoColectivo: 'ASAMBLEA' })
    );

    const colectivos = await colectivoService.listarColectivos();

    expect(colectivos).toHaveLength(2);
    expect(colectivos.map((colectivo) => colectivo.nombre).sort()).toEqual(['A', 'B']);
  });
});
