import { beforeEach, describe, expect, jest, test } from '@jest/globals';

jest.unstable_mockModule('../../src/clients/geo.client.js', () => ({
  arbolDeProvincias: jest.fn(),
}));

// Repositorio falso en memoria: guarda el último documento como lo haría Mongo.
let documentoGuardado = null;
jest.unstable_mockModule('../../src/repositories/geoSnapshot.repository.js', () => ({
  guardar: jest.fn(async ({ datos, tomadoEn }) => {
    documentoGuardado = { clave: 'geo', datos, tomadoEn };
    return documentoGuardado;
  }),
  obtener: jest.fn(async () => documentoGuardado),
}));

const geoClient = await import('../../src/clients/geo.client.js');
const snapshot = await import('../../src/clients/geo.snapshot.js');
const { SnapshotNoDisponibleError } = await import('../../src/errors/SnapshotNoDisponibleError.js');
const { SnapshotInvalidoError } = await import('../../src/errors/SnapshotInvalidoError.js');
const { ServicioExternoError } = await import('../../src/errors/ServicioExternoError.js');

const LA_FLORESTA = '1401401002';
const SAAVEDRA = '0208401002';

// La forma real que devuelve /provinces-tree de la API de Geo.
const cordoba = {
  id: '14',
  nombre: 'Córdoba',
  centroide: { lat: -32.1, lon: -63.8 },
  locations: [
    {
      categoria: 'Entidad',
      centroide: { lat: -31.39, lon: -64.05 },
      departamento: { id: '14014', nombre: 'Capital' },
      id: LA_FLORESTA,
      localidad_censal: { id: '14014010', nombre: 'Córdoba' },
      municipio: { id: '140077', nombre: 'Córdoba' },
      nombre: 'La Floresta',
      provincia: { id: '14', nombre: 'Córdoba' },
    },
  ],
};

const caba = {
  id: '02',
  nombre: 'Ciudad Autónoma de Buenos Aires',
  centroide: { lat: -34.6, lon: -58.4 },
  locations: [
    {
      categoria: 'Entidad',
      id: SAAVEDRA,
      nombre: 'Saavedra',
      provincia: { id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' },
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  documentoGuardado = null;
  snapshot._limpiar();
  geoClient.arbolDeProvincias.mockResolvedValue([cordoba, caba]);
});

describe('obtenerLocalidad', () => {
  test('falla si el snapshot no está cargado', () => {
    expect(() => snapshot.obtenerLocalidad(LA_FLORESTA)).toThrow(SnapshotNoDisponibleError);
  });

  test('devuelve null si la localidad no está en el snapshot', () => {
    snapshot._cargarDesde(new Map());

    expect(snapshot.obtenerLocalidad('9999999999')).toBeNull();
  });

  test('acepta el id como número', () => {
    snapshot._cargarDesde(new Map([[LA_FLORESTA, { id: LA_FLORESTA, nombre: 'La Floresta' }]]));

    expect(snapshot.obtenerLocalidad(Number(LA_FLORESTA))?.nombre).toBe('La Floresta');
  });
});

describe('tomar', () => {
  test('aplana el árbol de Geo en localidades', async () => {
    const { cantidad } = await snapshot.tomar();

    expect(cantidad).toBe(2);
    expect(snapshot.obtenerLocalidad(LA_FLORESTA)).toEqual({
      id: LA_FLORESTA,
      nombre: 'La Floresta',
      provincia: { id: '14', nombre: 'Córdoba' },
      municipio: { id: '140077', nombre: 'Córdoba' },
    });
  });

  test('una localidad sin municipio queda con municipio null', async () => {
    await snapshot.tomar();

    expect(snapshot.obtenerLocalidad(SAAVEDRA).municipio).toBeNull();
  });

  test('falla si el árbol no tiene localidades y no guarda nada', async () => {
    geoClient.arbolDeProvincias.mockResolvedValue([{ id: '14', nombre: 'Córdoba' }]);

    await expect(snapshot.tomar()).rejects.toThrow(SnapshotInvalidoError);
    expect(documentoGuardado).toBeNull();
  });

  test('si Geo está caído no guarda nada', async () => {
    geoClient.arbolDeProvincias.mockRejectedValue(new ServicioExternoError('caído'));

    await expect(snapshot.tomar()).rejects.toThrow(ServicioExternoError);
    expect(documentoGuardado).toBeNull();
  });
});

describe('cargar', () => {
  test('devuelve null si nunca se tomó un snapshot', async () => {
    expect(await snapshot.cargar()).toBeNull();
    expect(() => snapshot.obtenerLocalidad(LA_FLORESTA)).toThrow(SnapshotNoDisponibleError);
  });

  test('recupera de la base lo que guardó tomar, sin consultar a Geo', async () => {
    const tomado = await snapshot.tomar();
    snapshot._limpiar();
    geoClient.arbolDeProvincias.mockRejectedValue(new ServicioExternoError('caído'));

    const estado = await snapshot.cargar();

    expect(estado).toEqual({ cantidad: 2, tomadoEn: tomado.tomadoEn });
    expect(snapshot.obtenerLocalidad(LA_FLORESTA).nombre).toBe('La Floresta');
    expect(snapshot.obtenerLocalidad(SAAVEDRA).provincia.id).toBe('02');
  });
});
