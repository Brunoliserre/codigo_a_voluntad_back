import { afterEach, describe, expect, jest, test } from '@jest/globals';

process.env.GEO_API_URL = 'http://geo.test';

const geoClient = await import('../../src/clients/geo.client.js');
const { ServicioExternoError } = await import('../../src/errors/ServicioExternoError.js');

const LA_FLORESTA = '1401401002';
const SAAVEDRA = '0208401002';

// La forma real que devuelve /provinces-tree de la API de Geo.
const cordoba = {
  id: '14',
  nombre: 'Córdoba',
  locations: [
    {
      categoria: 'Entidad',
      id: LA_FLORESTA,
      nombre: 'La Floresta',
      municipio: { id: '140077', nombre: 'Córdoba' },
      provincia: { id: '14', nombre: 'Córdoba' },
    },
  ],
};

const caba = {
  id: '02',
  nombre: 'Ciudad Autónoma de Buenos Aires',
  locations: [
    {
      categoria: 'Entidad',
      id: SAAVEDRA,
      nombre: 'Saavedra',
      provincia: { id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' },
    },
  ],
};

const geoResponde = (cuerpo, status = 200) => {
  globalThis.fetch = jest.fn(async () => ({
    status,
    ok: status < 400,
    json: async () => cuerpo,
  }));
};

afterEach(() => jest.restoreAllMocks());

describe('obtenerImagenDeUbicaciones', () => {
  test('aplana el árbol de provincias en localidades por id', async () => {
    geoResponde([cordoba, caba]);

    const localidades = await geoClient.obtenerImagenDeUbicaciones();

    expect(localidades.size).toBe(2);
    expect(localidades.get(LA_FLORESTA)).toEqual({
      id: LA_FLORESTA,
      nombre: 'La Floresta',
      provincia: { id: '14', nombre: 'Córdoba' },
      municipio: { id: '140077', nombre: 'Córdoba' },
    });
  });

  test('una localidad sin municipio queda con municipio null', async () => {
    geoResponde([cordoba, caba]);

    const localidades = await geoClient.obtenerImagenDeUbicaciones();

    expect(localidades.get(SAAVEDRA).municipio).toBeNull();
  });

  test('falla si el árbol no tiene localidades', async () => {
    geoResponde([{ id: '14', nombre: 'Córdoba' }]);

    await expect(geoClient.obtenerImagenDeUbicaciones()).rejects.toThrow(ServicioExternoError);
  });

  test('falla si Geo responde con error', async () => {
    geoResponde({}, 500);

    await expect(geoClient.obtenerImagenDeUbicaciones()).rejects.toThrow(ServicioExternoError);
  });

  test('falla si no se puede contactar a Geo', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new Error('ECONNREFUSED');
    });

    await expect(geoClient.obtenerImagenDeUbicaciones()).rejects.toThrow(ServicioExternoError);
  });
});
