import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

beforeEach(() => {
  colectivosRepo._reset();
});

describe('crearColectivo', () => {
  test('crea un colectivo con los datos indicados', () => {
    const colectivo = colectivoService.crearColectivo({
      nombre: 'Almas Caritativas',
      descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
      tipoColectivo: 'ONG',
    });

    expect(colectivo.id).toBe(1);
    expect(colectivo.nombre).toBe('Almas Caritativas');
  });

  test('falla si falta el nombre', () => {
    expect(() =>
      colectivoService.crearColectivo({
        descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
        tipoColectivo: 'ONG',
      })
    ).toThrow(DatosInvalidosError);
  });

  test('obtengo el colectivo por id', () => {
    const colectivo = colectivoService.crearColectivo({
      nombre: 'Almas Caritativas',
      descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
      tipoColectivo: 'ONG',
    });

    const obtenido = colectivoService.obtenerColectivo(colectivo.id);

    expect(obtenido).toBe(colectivo);
  });

  test('lanza NotFoundError si no existe', () => {
    expect(() => colectivoService.obtenerColectivo(99)).toThrow(NotFoundError);
  });
});

describe('listarColectivos', () => {
  test('devuelve lista vacía cuando no hay ninguno', () => {
    expect(colectivoService.listarColectivos()).toEqual([]);
  });

  test('devuelve todos los colectivos creados', () => {
    colectivoService.crearColectivo({ nombre: 'A', descripcion: 'x', tipoColectivo: 'ONG' });
    colectivoService.crearColectivo({ nombre: 'B', descripcion: 'y', tipoColectivo: 'ASAMBLEA' });

    const colectivos = colectivoService.listarColectivos();

    expect(colectivos).toHaveLength(2);
    expect(colectivos.map((c) => c.nombre)).toEqual(['A', 'B']);
  });
});
