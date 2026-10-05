import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

beforeEach(() => {
  colectivosRepo._reset();
});

describe('crearColectivo', () => {
  test('crea un colectivo con los datos indicados', async () => {
    const colectivo = await colectivoService.crearColectivo({
      nombre: 'Almas Caritativas',
      descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
      tipoColectivo: 'ONG',
    });

    expect(colectivo.id).toBe(1);
    expect(colectivo.nombre).toBe('Almas Caritativas');
  });

  test('obtengo el colectivo por id', async () => {
    const colectivo = await colectivoService.crearColectivo({
      nombre: 'Almas Caritativas',
      descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
      tipoColectivo: 'ONG',
    });

    const obtenido = await colectivoService.obtenerColectivo(colectivo.id);

    expect(obtenido).toBe(colectivo);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colectivoService.obtenerColectivo(99)).rejects.toThrow(NotFoundError);
  });

  test('el error se informa como Promise rechazada y no como excepción síncrona', () => {
    let resultado;

    expect(() => {
      resultado = colectivoService.obtenerColectivo(99);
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
    await colectivoService.crearColectivo({ nombre: 'A', descripcion: 'x', tipoColectivo: 'ONG' });
    await colectivoService.crearColectivo({
      nombre: 'B',
      descripcion: 'y',
      tipoColectivo: 'ASAMBLEA',
    });

    const colectivos = await colectivoService.listarColectivos();

    expect(colectivos).toHaveLength(2);
    expect(colectivos.map((c) => c.nombre)).toEqual(['A', 'B']);
  });
});
