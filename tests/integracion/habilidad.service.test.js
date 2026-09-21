import { beforeEach, describe, expect, test } from '@jest/globals';
import * as habilidadService from '../../src/services/habilidad.service';
import * as habilidadRepo from '../../src/repositories/habilidad.repository';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError';
import { NotFoundError } from '../../src/errors/NotFoundError';

beforeEach(() => {
  habilidadRepo._reset();
});

describe('crearHabilidad', () => {
  test('crear una habilidad con los datos indicados', () => {
    const habilidad = habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    expect(habilidad.id).toBe(1);
    expect(habilidad.titulo).toBe('Desarrollador Backend');
  });

  test('falla si ya existe una habilidad con el mismo código', () => {
    habilidadService.crearHabilidad({ titulo: 'Desarrollo Web', descripcion: 'x' });

    expect(() =>
      habilidadService.crearHabilidad({ titulo: 'desarrollo   web', descripcion: 'y' })
    ).toThrow(DatosInvalidosError);
  });

  test('obtengo la habilidad por id', () => {
    const habilidad = habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    const obtenido = habilidadService.obtenerHabilidad(habilidad.id);

    expect(obtenido).toBe(habilidad);
  });

  test('lanza NotFoundError si no existe', () => {
    expect(() => habilidadService.obtenerHabilidad(99)).toThrow(NotFoundError);
  });
});

describe('obtenerPorIds', () => {
  test('obtengo varias habilidades por sus ids', () => {
    const back = habilidadService.crearHabilidad({ titulo: 'A', descripcion: 'x' });
    const front = habilidadService.crearHabilidad({ titulo: 'B', descripcion: 'y' });

    const obtenidas = habilidadService.obtenerPorIds([back.id, front.id]);

    expect(obtenidas).toHaveLength(2);
    expect(obtenidas).toEqual([back, front]);
  });

  test('lanza DatosInvalidosError si algún id no existe', () => {
    const backend = habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    expect(() => habilidadService.obtenerPorIds([backend.id, 99])).toThrow(DatosInvalidosError);
  });

  test('devuelve lista vacía si no se pasan ids', () => {
    expect(habilidadService.obtenerPorIds()).toEqual([]);
  });
});

describe('listarHabilidades', () => {
  test('devuelve lista vacía cuando no hay ninguna', () => {
    expect(habilidadService.listarHabilidades()).toEqual([]);
  });

  test('devuelve todas las habilidades creadas', () => {
    habilidadService.crearHabilidad({ titulo: 'A', descripcion: 'x' });
    habilidadService.crearHabilidad({ titulo: 'B', descripcion: 'y' });

    const habilidades = habilidadService.listarHabilidades();

    expect(habilidades).toHaveLength(2);
    expect(habilidades.map((h) => h.titulo)).toEqual(['A', 'B']);
  });
});
