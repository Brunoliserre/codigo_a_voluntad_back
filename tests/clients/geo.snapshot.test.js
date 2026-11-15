import { afterAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const LA_FLORESTA = '1401401002';

const laFloresta = {
  id: LA_FLORESTA,
  nombre: 'La Floresta',
  provincia: { id: '14', nombre: 'Córdoba' },
  municipio: { id: '140077', nombre: 'Córdoba' },
};

const carpeta = await mkdtemp(path.join(tmpdir(), 'geo-snapshot-'));
const archivo = path.join(carpeta, 'geo-snapshot.json');

let snapshot;
let SnapshotNoDisponibleError;

// El snapshot vive en una variable del módulo: volver a importarlo simula un proceso recién arrancado
const reiniciar = async () => {
  jest.resetModules();
  snapshot = await import('../../src/clients/geo.snapshot.js');
  ({ SnapshotNoDisponibleError } = await import('../../src/errors/SnapshotNoDisponibleError.js'));
};

beforeEach(async () => {
  process.env.GEO_SNAPSHOT_ARCHIVO = archivo;
  await rm(archivo, { force: true });
  await reiniciar();
});

afterAll(() => rm(carpeta, { recursive: true, force: true }));

describe('obtenerLocalidad', () => {
  test('falla si el snapshot no está cargado', () => {
    expect(() => snapshot.obtenerLocalidad(LA_FLORESTA)).toThrow(SnapshotNoDisponibleError);
  });

  test('devuelve null si la localidad no está en el snapshot', async () => {
    await snapshot.guardar(new Map());

    expect(snapshot.obtenerLocalidad('9999999999')).toBeNull();
  });

  test('acepta el id como número', async () => {
    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]));

    expect(snapshot.obtenerLocalidad(Number(LA_FLORESTA)).nombre).toBe('La Floresta');
  });
});

describe('guardar', () => {
  test('deja las localidades en memoria con la fecha indicada', async () => {
    const fecha = new Date('2026-10-20T03:00:00Z');

    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]), fecha);

    expect(snapshot.estado()).toEqual({ cantidad: 1, tomadoEn: fecha });
    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });

  test('escribe el respaldo en el archivo', async () => {
    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]));

    const respaldo = JSON.parse(await readFile(archivo, 'utf8'));
    expect(respaldo.localidades).toEqual([laFloresta]);
  });

  test('si no puede escribir el respaldo igual deja el snapshot en memoria', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    // Un archivo no puede hacer de carpeta: la creación del directorio falla
    await writeFile(archivo, '');
    process.env.GEO_SNAPSHOT_ARCHIVO = path.join(archivo, 'no', 'se', 'puede.json');

    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]));

    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
    jest.restoreAllMocks();
  });
});

describe('cargarRespaldo', () => {
  test('devuelve null si no hay respaldo', async () => {
    expect(await snapshot.cargarRespaldo()).toBeNull();
    expect(() => snapshot.obtenerLocalidad(LA_FLORESTA)).toThrow(SnapshotNoDisponibleError);
  });

  test('recupera lo que guardó guardar en un proceso anterior', async () => {
    const fecha = new Date('2026-10-20T03:00:00Z');
    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]), fecha);
    await reiniciar();

    const estado = await snapshot.cargarRespaldo();

    expect(estado).toEqual({ cantidad: 1, tomadoEn: fecha });
    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });

  test('ignora un respaldo corrupto', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await writeFile(archivo, '{ esto no es json');

    expect(await snapshot.cargarRespaldo()).toBeNull();
    jest.restoreAllMocks();
  });
});

describe('listarLocalidades', () => {
  test('falla si el snapshot no está cargado', () => {
    expect(() => snapshot.listarLocalidades()).toThrow(SnapshotNoDisponibleError);
  });

  test('devuelve todas las localidades del snapshot', async () => {
    await snapshot.guardar(new Map([[LA_FLORESTA, laFloresta]]));

    expect(snapshot.listarLocalidades()).toEqual([laFloresta]);
  });
});
