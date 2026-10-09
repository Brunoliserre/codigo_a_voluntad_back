import { beforeEach, describe, expect, test } from '@jest/globals';
import * as habilidadService from '../../src/services/habilidad.service';
import * as habilidadRepo from '../../src/repositories/habilidad.repository';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError';
import { NotFoundError } from '../../src/errors/NotFoundError';
import { HabilidadDuplicadaError } from '../../src/errors/HabilidadDuplicadaError';

beforeEach(() => {
  habilidadRepo._reset();
});

describe('crearHabilidad', () => {
  test('crear una habilidad con los datos indicados', async () => {
    const habilidad = await habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    expect(habilidad.id).toBe(1);
    expect(habilidad.titulo).toBe('Desarrollador Backend');
  });

  test('falla si ya existe una habilidad con el mismo código', async () => {
    await habilidadService.crearHabilidad({ titulo: 'Desarrollo Web', descripcion: 'x' });

    await expect(
      habilidadService.crearHabilidad({ titulo: 'desarrollo   web', descripcion: 'y' })
    ).rejects.toThrow(HabilidadDuplicadaError);
  });

  test('obtengo la habilidad por id', async () => {
    const habilidad = await habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    const obtenido = await habilidadService.obtenerHabilidad(habilidad.id);

    expect(obtenido).toBe(habilidad);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(habilidadService.obtenerHabilidad(99)).rejects.toThrow(NotFoundError);
  });
});

describe('obtenerPorIds', () => {
  test('obtengo varias habilidades por sus ids', async () => {
    const back = await habilidadService.crearHabilidad({ titulo: 'A', descripcion: 'x' });
    const front = await habilidadService.crearHabilidad({ titulo: 'B', descripcion: 'y' });

    const obtenidas = await habilidadService.obtenerPorIds([back.id, front.id]);

    expect(obtenidas).toHaveLength(2);
    expect(obtenidas).toEqual([back, front]);
  });

  test('lanza DatosInvalidosError si algún id no existe', async () => {
    const backend = await habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    await expect(habilidadService.obtenerPorIds([backend.id, 99])).rejects.toThrow(
      DatosInvalidosError
    );
  });

  test('devuelve lista vacía si no se pasan ids', async () => {
    expect(await habilidadService.obtenerPorIds()).toEqual([]);
  });
});

describe('listarHabilidades', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await habilidadService.listarHabilidades()).toEqual([]);
  });

  test('devuelve todas las habilidades creadas', async () => {
    await habilidadService.crearHabilidad({ titulo: 'A', descripcion: 'x' });
    await habilidadService.crearHabilidad({ titulo: 'B', descripcion: 'y' });

    const habilidades = await habilidadService.listarHabilidades();

    expect(habilidades).toHaveLength(2);
    expect(habilidades.map((h) => h.titulo)).toEqual(['A', 'B']);
  });
});
