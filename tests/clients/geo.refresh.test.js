import { afterAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// El cron real no corre en los tests: se captura la función que se le programa.
let programada = null;
const cronFalso = {
  validate: (expresion) => expresion !== 'esto no es un cron',
  schedule: jest.fn((expresion, funcion) => {
    programada = { expresion, funcion };
    return { stop: jest.fn() };
  }),
};
jest.unstable_mockModule('node-cron', () => ({ default: cronFalso }));

jest.unstable_mockModule('../../src/clients/geo.client.js', () => ({
  obtenerImagenDeUbicaciones: jest.fn(),
}));

const geoClient = await import('../../src/clients/geo.client.js');
const snapshot = await import('../../src/clients/geo.snapshot.js');
const refresh = await import('../../src/clients/geo.refresh.js');
const { ServicioExternoError } = await import('../../src/errors/ServicioExternoError.js');

const LA_FLORESTA = '1401401002';
const SAAVEDRA = '0208401002';

const laFloresta = { id: LA_FLORESTA, nombre: 'La Floresta', provincia: { id: '14' } };
const saavedra = { id: SAAVEDRA, nombre: 'Saavedra', provincia: { id: '02' } };

const carpeta = await mkdtemp(path.join(tmpdir(), 'geo-refresh-'));
process.env.GEO_SNAPSHOT_ARCHIVO = path.join(carpeta, 'geo-snapshot.json');

const geoCaido = () =>
  geoClient.obtenerImagenDeUbicaciones.mockRejectedValue(new ServicioExternoError('caído'));

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  delete process.env.GEO_REFRESH_CRON;
  programada = null;
  snapshot._limpiar();
  await rm(process.env.GEO_SNAPSHOT_ARCHIVO, { force: true });
  geoClient.obtenerImagenDeUbicaciones.mockResolvedValue(new Map([[LA_FLORESTA, laFloresta]]));
});

afterAll(() => rm(carpeta, { recursive: true, force: true }));

describe('iniciar', () => {
  test('carga el snapshot desde Geo', async () => {
    await refresh.iniciar();

    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });

  test('programa el refresh con el cron por defecto', async () => {
    await refresh.iniciar();

    expect(programada.expresion).toBe('0 3 * * *');
  });

  test('el cron se puede configurar con GEO_REFRESH_CRON', async () => {
    process.env.GEO_REFRESH_CRON = '*/30 * * * *';

    await refresh.iniciar();

    expect(programada.expresion).toBe('*/30 * * * *');
  });

  test('falla si GEO_REFRESH_CRON no es una expresión válida', async () => {
    process.env.GEO_REFRESH_CRON = 'esto no es un cron';

    await expect(refresh.iniciar()).rejects.toThrow('GEO_REFRESH_CRON');
  });

  test('si Geo está caído usa el respaldo de la última vez', async () => {
    await refresh.iniciar();
    snapshot._limpiar();
    geoCaido();

    await refresh.iniciar();

    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });

  test('si Geo está caído y no hay respaldo arranca igual y programa el cron', async () => {
    geoCaido();

    await refresh.iniciar();

    expect(snapshot.estado()).toBeNull();
    expect(programada).not.toBeNull();
  });
});

describe('el refresh programado', () => {
  test('reemplaza el snapshot por la imagen nueva', async () => {
    await refresh.iniciar();
    geoClient.obtenerImagenDeUbicaciones.mockResolvedValue(new Map([[SAAVEDRA, saavedra]]));

    await programada.funcion();

    expect(snapshot.obtenerLocalidad(SAAVEDRA)).toEqual(saavedra);
    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toBeNull();
  });

  test('si Geo falla conserva el snapshot anterior y no propaga el error', async () => {
    await refresh.iniciar();
    geoCaido();

    await expect(programada.funcion()).resolves.toBeUndefined();

    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });

  test('si el servidor arrancó sin snapshot, el cron lo carga cuando Geo vuelve', async () => {
    geoCaido();
    await refresh.iniciar();
    geoClient.obtenerImagenDeUbicaciones.mockResolvedValue(new Map([[LA_FLORESTA, laFloresta]]));

    await programada.funcion();

    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual(laFloresta);
  });
});
