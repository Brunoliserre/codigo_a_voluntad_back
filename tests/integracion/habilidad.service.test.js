import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { HabilidadDuplicadaError } from '../../src/errors/HabilidadDuplicadaError.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

describe('crearHabilidad', () => {
  test('crear una habilidad con los datos indicados', async () => {
    const habilidad = await habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    expect(habilidad.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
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

    expect(obtenido).toEqual(habilidad);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(habilidadService.obtenerHabilidad(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });
});

describe('obtenerPorIds', () => {
  test('obtengo varias habilidades por sus ids', async () => {
    const back = await habilidadService.crearHabilidad({ titulo: 'A', descripcion: 'x' });
    const front = await habilidadService.crearHabilidad({ titulo: 'B', descripcion: 'y' });

    const obtenidas = await habilidadService.obtenerPorIds([back.id, front.id]);

    expect(obtenidas).toHaveLength(2);
    expect(obtenidas.map((habilidad) => habilidad.id).sort()).toEqual([back.id, front.id].sort());
  });

  test('lanza DatosInvalidosError si algún id no existe', async () => {
    const backend = await habilidadService.crearHabilidad({
      titulo: 'Desarrollador Backend',
      descripcion: 'Desarrollador especializado en backend',
    });

    await expect(habilidadService.obtenerPorIds([backend.id, ID_INEXISTENTE])).rejects.toThrow(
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
    expect(habilidades.map((habilidad) => habilidad.titulo).sort()).toEqual(['A', 'B']);
  });
});

describe('crearHabilidad después de un renombre', () => {
  test('falla si el título coincide con el de una habilidad renombrada', async () => {
    const node = await habilidadService.crearHabilidad({
      titulo: 'Backend Node',
      descripcion: 'x',
    });
    await habilidadService.renombrarHabilidad(node.id, 'Node.js');

    await expect(
      habilidadService.crearHabilidad({ titulo: 'node.JS', descripcion: 'y' })
    ).rejects.toThrow(HabilidadDuplicadaError);
  });
});
