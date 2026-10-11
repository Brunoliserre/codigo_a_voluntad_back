import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

jest.unstable_mockModule('../../src/clients/geo.snapshot.js', () => ({
  obtenerLocalidad: jest.fn(),
}));

const geoSnapshot = await import('../../src/clients/geo.snapshot.js');

const colectivoService = await import('../../src/services/colectivo.service.js');
const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');

const ID_INEXISTENTE = '6ac8368eb9e0b812efccffff';
const LOCALIDAD_ID = '1401401002';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

// La forma real que devuelve /locations/{id} de la API de Geo.
const locationDeGeo = (extra = {}) => ({
  categoria: 'Entidad',
  centroide: { lat: -31.3968471082745, lon: -64.0598690981123 },
  departamento: { id: '14014', nombre: 'Capital' },
  id: LOCALIDAD_ID,
  localidad_censal: { id: '14014010', nombre: 'Córdoba' },
  municipio: { id: '140077', nombre: 'Córdoba' },
  nombre: 'La Floresta',
  provincia: { id: '14', nombre: 'Córdoba' },
  ...extra,
});

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();
  jest.clearAllMocks();
  geoSnapshot.obtenerLocalidad.mockResolvedValue(locationDeGeo());
});

describe('crearColectivo', () => {
  test('crea un colectivo con los datos indicados', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(colectivo.id).toMatch(/^[0-9a-f]{24}$/);
    expect(colectivo.nombre).toBe('Almas Caritativas');
  });

  test('obtengo el colectivo por id', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(await colectivoService.obtenerColectivo(colectivo.id)).toEqual(colectivo);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colectivoService.obtenerColectivo(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });

  test('el error se informa como Promise rechazada y no como excepción síncrona', () => {
    let resultado;

    expect(() => {
      resultado = colectivoService.obtenerColectivo(ID_INEXISTENTE);
    }).not.toThrow();
    expect(resultado).toBeInstanceOf(Promise);

    return expect(resultado).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('crearColectivo con ubicación', () => {
  test('resuelve la ubicación contra la API de Geo', async () => {
    const colectivo = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    expect(geoSnapshot.obtenerLocalidad).toHaveBeenCalledWith(LOCALIDAD_ID);
    expect(colectivo.ubicacion.provinciaId).toBe('14');
    expect(colectivo.ubicacion.provinciaNombre).toBe('Córdoba');
    expect(colectivo.ubicacion.municipioId).toBe('140077');
    expect(colectivo.ubicacion.localidadId).toBe(LOCALIDAD_ID);
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
    expect(colectivo.ubicacion.esNacional()).toBe(false);
  });

  test('la ubicación queda persistida', async () => {
    const creado = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    const colectivo = await colectivoService.obtenerColectivo(creado.id);

    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
    expect(colectivo.ubicacion.esNacional()).toBe(false);
  });

  test('sin localidad el alcance es nacional y no se consulta a Geo', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(colectivo.ubicacion).toBeNull();
    expect(geoSnapshot.obtenerLocalidad).not.toHaveBeenCalled();
  });

  test('acepta una localidad sin municipio', async () => {
    geoSnapshot.obtenerLocalidad.mockResolvedValue(locationDeGeo({ municipio: undefined }));

    const colectivo = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    expect(colectivo.ubicacion.municipioId).toBeNull();
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
  });

  test('falla si la localidad no existe y no guarda nada', async () => {
    geoSnapshot.obtenerLocalidad.mockResolvedValue(null);

    await expect(
      colectivoService.crearColectivo(datosColectivo({ localidadId: ID_INEXISTENTE }))
    ).rejects.toThrow(DatosInvalidosError);

    expect(await colectivoService.listarColectivos()).toEqual([]);
  });
});

describe('listarColectivos', () => {
  test('devuelve lista vacía cuando no hay ninguno', async () => {
    expect(await colectivoService.listarColectivos()).toEqual([]);
  });

  test('devuelve todos los colectivos creados', async () => {
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'A' }));
    await colectivoService.crearColectivo(
      datosColectivo({ nombre: 'B', tipoColectivo: 'ASAMBLEA' })
    );

    const colectivos = await colectivoService.listarColectivos();

    expect(colectivos).toHaveLength(2);
    expect(colectivos.map((colectivo) => colectivo.nombre).sort()).toEqual(['A', 'B']);
  });
});
