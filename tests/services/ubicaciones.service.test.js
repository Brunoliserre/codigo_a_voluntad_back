import { beforeEach, describe, expect, jest, test } from '@jest/globals';

jest.unstable_mockModule('../../src/clients/geo.snapshot.js', () => ({
  obtenerLocalidad: jest.fn(),
}));

const geoSnapshot = await import('../../src/clients/geo.snapshot.js');
const { Ubicacion } = await import('../../src/domain/colectivo/ubicacion.js');
const ubicacionesService = await import('../../src/services/ubicaciones.service.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');
const { SnapshotNoDisponibleError } = await import('../../src/errors/SnapshotNoDisponibleError.js');

const LOCALIDAD_ID = '1401401002';

const localidad = (extra = {}) => ({
  id: LOCALIDAD_ID,
  nombre: 'La Floresta',
  provincia: { id: '14', nombre: 'Córdoba' },
  municipio: { id: '140077', nombre: 'Córdoba' },
  ...extra,
});

beforeEach(() => {
  jest.resetAllMocks();
  geoSnapshot.obtenerLocalidad.mockReturnValue(localidad());
});

describe('resolverUbicacion', () => {
  test('arma la ubicación con la localidad del snapshot', () => {
    const ubicacion = ubicacionesService.resolverUbicacion(LOCALIDAD_ID);

    expect(ubicacion.provinciaId).toBe('14');
    expect(ubicacion.provinciaNombre).toBe('Córdoba');
    expect(ubicacion.municipioId).toBe('140077');
    expect(ubicacion.localidadId).toBe(LOCALIDAD_ID);
    expect(ubicacion.localidadNombre).toBe('La Floresta');
    expect(ubicacion.esNacional()).toBe(false);
  });

  test('acepta una localidad sin municipio', () => {
    geoSnapshot.obtenerLocalidad.mockReturnValue(localidad({ municipio: null }));

    const ubicacion = ubicacionesService.resolverUbicacion(LOCALIDAD_ID);

    expect(ubicacion.municipioId).toBeNull();
    expect(ubicacion.localidadNombre).toBe('La Floresta');
  });

  test('lanza DatosInvalidosError si la localidad no existe', () => {
    geoSnapshot.obtenerLocalidad.mockReturnValue(null);

    expect(() => ubicacionesService.resolverUbicacion('9999999999')).toThrow(DatosInvalidosError);
  });

  test('deja pasar el error si el snapshot no está disponible', () => {
    geoSnapshot.obtenerLocalidad.mockImplementation(() => {
      throw new SnapshotNoDisponibleError();
    });

    expect(() => ubicacionesService.resolverUbicacion(LOCALIDAD_ID)).toThrow(
      SnapshotNoDisponibleError
    );
  });
});

describe('completarUbicacion', () => {
  const soloIds = () =>
    new Ubicacion({ provinciaId: '14', municipioId: '140077', localidadId: LOCALIDAD_ID });

  test('agrega los nombres que faltan con los del snapshot', () => {
    const ubicacion = ubicacionesService.completarUbicacion(soloIds());

    expect(ubicacion.provinciaNombre).toBe('Córdoba');
    expect(ubicacion.municipioNombre).toBe('Córdoba');
    expect(ubicacion.localidadNombre).toBe('La Floresta');
    expect(ubicacion.localidadId).toBe(LOCALIDAD_ID);
  });

  test('si la localidad ya no está en el snapshot devuelve la ubicación con solo los ids', () => {
    geoSnapshot.obtenerLocalidad.mockReturnValue(null);

    const ubicacion = ubicacionesService.completarUbicacion(soloIds());

    expect(ubicacion.localidadId).toBe(LOCALIDAD_ID);
    expect(ubicacion.localidadNombre).toBeNull();
  });

  test('deja pasar el error si el snapshot no está disponible', () => {
    geoSnapshot.obtenerLocalidad.mockImplementation(() => {
      throw new SnapshotNoDisponibleError();
    });

    expect(() => ubicacionesService.completarUbicacion(soloIds())).toThrow(
      SnapshotNoDisponibleError
    );
  });
});
