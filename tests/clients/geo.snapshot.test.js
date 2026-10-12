import { beforeEach, describe, expect, jest, test } from '@jest/globals';

jest.unstable_mockModule('../../src/clients/geo.client.js', () => ({
  obtenerLocalidad: jest.fn(),
}));

const geoClient = await import('../../src/clients/geo.client.js');
const snapshot = await import('../../src/clients/geo.snapshot.js');

const LA_FLORESTA = '1401401002';
const OTRA = '1401401003';

const location = (id) => ({
  id,
  nombre: 'La Floresta',
  provincia: { id: '14', nombre: 'Córdoba' },
  municipio: { id: '140077', nombre: 'Córdoba' },
});

beforeEach(() => {
  jest.clearAllMocks();
  snapshot._limpiar();
  geoClient.obtenerLocalidad.mockImplementation(async (id) => location(id));
});

describe('obtenerLocalidad', () => {
  test('devuelve la localidad que trae la API', async () => {
    const localidad = await snapshot.obtenerLocalidad(LA_FLORESTA);

    expect(localidad.id).toBe(LA_FLORESTA);
    expect(geoClient.obtenerLocalidad).toHaveBeenCalledWith(LA_FLORESTA);
  });

  test('consulta la API una sola vez para la misma localidad', async () => {
    await snapshot.obtenerLocalidad(LA_FLORESTA);
    await snapshot.obtenerLocalidad(LA_FLORESTA);
    await snapshot.obtenerLocalidad(LA_FLORESTA);

    expect(geoClient.obtenerLocalidad).toHaveBeenCalledTimes(1);
  });

  test('la segunda vez devuelve lo mismo que la primera', async () => {
    const primera = await snapshot.obtenerLocalidad(LA_FLORESTA);
    const segunda = await snapshot.obtenerLocalidad(LA_FLORESTA);

    expect(segunda).toEqual(primera);
  });

  test('consulta la API una vez por cada localidad distinta', async () => {
    await snapshot.obtenerLocalidad(LA_FLORESTA);
    await snapshot.obtenerLocalidad(OTRA);

    expect(geoClient.obtenerLocalidad).toHaveBeenCalledTimes(2);
  });

  test('devuelve null si la localidad no existe', async () => {
    geoClient.obtenerLocalidad.mockResolvedValue(null);

    expect(await snapshot.obtenerLocalidad('9999999999')).toBeNull();
  });

  test('no cachea una localidad inexistente', async () => {
    geoClient.obtenerLocalidad.mockResolvedValue(null);

    await snapshot.obtenerLocalidad('9999999999');
    await snapshot.obtenerLocalidad('9999999999');

    expect(geoClient.obtenerLocalidad).toHaveBeenCalledTimes(2);
  });
});
