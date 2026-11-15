import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

jest.unstable_mockModule('../../src/services/ubicaciones.service.js', () => ({
  resolverUbicacion: jest.fn(),
  completarUbicacion: jest.fn(),
}));

const ubicacionesService = await import('../../src/services/ubicaciones.service.js');
const { Ubicacion } = await import('../../src/domain/colectivo/ubicacion.js');

const colectivoService = await import('../../src/services/colectivo.service.js');
const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';
const LOCALIDAD_ID = '1401401002';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Nuestro objetivo es ayudar sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

const ubicacionDeLaFloresta = () =>
  new Ubicacion({
    provinciaId: '14',
    provinciaNombre: 'Córdoba',
    municipioId: '140077',
    municipioNombre: 'Córdoba',
    localidadId: LOCALIDAD_ID,
    localidadNombre: 'La Floresta',
  });

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();
  jest.resetAllMocks();
  ubicacionesService.resolverUbicacion.mockReturnValue(ubicacionDeLaFloresta());
  // El snapshot completa los nombres de cualquier ubicación que le llegue con solo los ids
  ubicacionesService.completarUbicacion.mockReturnValue(ubicacionDeLaFloresta());
});

describe('crearColectivo', () => {
  test('crea un colectivo con los datos indicados', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(colectivo.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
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
  test('devuelve la ubicación que resuelve el service de ubicaciones', async () => {
    const colectivo = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    expect(colectivo.ubicacion.provinciaId).toBe('14');
    expect(colectivo.ubicacion.provinciaNombre).toBe('Córdoba');
    expect(colectivo.ubicacion.municipioId).toBe('140077');
    expect(colectivo.ubicacion.localidadId).toBe(LOCALIDAD_ID);
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
    expect(colectivo.ubicacion.esNacional()).toBe(false);
  });

  test('en la base se guardan solo los ids, sin los nombres', async () => {
    const creado = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    const guardado = await colectivoService.obtenerColectivo(creado.id);

    expect(guardado.ubicacion.provinciaId).toBe('14');
    expect(guardado.ubicacion.municipioId).toBe('140077');
    expect(guardado.ubicacion.localidadId).toBe(LOCALIDAD_ID);
    expect(guardado.ubicacion.provinciaNombre).toBeNull();
    expect(guardado.ubicacion.municipioNombre).toBeNull();
    expect(guardado.ubicacion.localidadNombre).toBeNull();
  });

  test('sin localidad el alcance es nacional', async () => {
    const colectivo = await colectivoService.crearColectivo(datosColectivo());

    expect(colectivo.ubicacion).toBeNull();
  });

  test('falla si la localidad no existe y no guarda nada', async () => {
    ubicacionesService.resolverUbicacion.mockImplementation(() => {
      throw new DatosInvalidosError('No existe la localidad');
    });

    await expect(
      colectivoService.crearColectivo(datosColectivo({ localidadId: ID_INEXISTENTE }))
    ).rejects.toThrow(DatosInvalidosError);

    expect((await colectivoService.listarColectivos()).total).toBe(0);
  });
});

describe('obtenerColectivoConUbicacion', () => {
  test('completa los nombres de la ubicación con los del snapshot', async () => {
    const creado = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    const colectivo = await colectivoService.obtenerColectivoConUbicacion(creado.id);

    expect(colectivo.ubicacion.provinciaNombre).toBe('Córdoba');
    expect(colectivo.ubicacion.municipioNombre).toBe('Córdoba');
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
    expect(colectivo.ubicacion.esNacional()).toBe(false);
  });

  test('un colectivo nacional sigue sin ubicación', async () => {
    const creado = await colectivoService.crearColectivo(datosColectivo());

    const colectivo = await colectivoService.obtenerColectivoConUbicacion(creado.id);

    expect(colectivo.ubicacion).toBeNull();
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colectivoService.obtenerColectivoConUbicacion(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('listarColectivos', () => {
  test('devuelve una página vacía cuando no hay ninguno', async () => {
    expect(await colectivoService.listarColectivos()).toEqual({
      resultados: [],
      pagina: 1,
      limite: 10,
      total: 0,
    });
  });

  test('devuelve todos los colectivos creados', async () => {
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'A' }));
    await colectivoService.crearColectivo(
      datosColectivo({ nombre: 'B', tipoColectivo: 'ASAMBLEA' })
    );

    const { resultados, total } = await colectivoService.listarColectivos();

    expect(total).toBe(2);
    expect(resultados.map((colectivo) => colectivo.nombre).sort()).toEqual(['A', 'B']);
  });

  test('pagina del más nuevo al más viejo, y con orden antiguos al revés', async () => {
    for (const nombre of ['A', 'B', 'C']) {
      await colectivoService.crearColectivo(datosColectivo({ nombre }));
    }
    const nombres = async (pedido) =>
      (await colectivoService.listarColectivos(pedido)).resultados.map((c) => c.nombre);

    expect(await nombres({ limite: 2, pagina: 1 })).toEqual(['C', 'B']);
    expect(await nombres({ limite: 2, pagina: 2 })).toEqual(['A']);
    expect(await nombres({ limite: 2, pagina: 1, orden: 'antiguos' })).toEqual(['A', 'B']);
  });

  test('el total cuenta todos los que cumplen el filtro, no solo los de la página', async () => {
    for (const nombre of ['Comedor A', 'Comedor B', 'Otro']) {
      await colectivoService.crearColectivo(datosColectivo({ nombre }));
    }

    const pagina = await colectivoService.listarColectivos({ q: 'comedor', limite: 1 });

    expect(pagina.resultados).toHaveLength(1);
    expect(pagina.total).toBe(2);
  });

  test('completa los nombres de la ubicación de los que la tienen', async () => {
    await colectivoService.crearColectivo(
      datosColectivo({ nombre: 'Local', localidadId: LOCALIDAD_ID })
    );
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'Nacional' }));

    const { resultados } = await colectivoService.listarColectivos();
    const porNombre = Object.fromEntries(resultados.map((c) => [c.nombre, c]));

    expect(porNombre.Local.ubicacion.localidadNombre).toBe('La Floresta');
    expect(porNombre.Nacional.ubicacion).toBeNull();
  });
});

describe('actualizarColectivo', () => {
  test('cambia solo los campos indicados y los persiste', async () => {
    const creado = await colectivoService.crearColectivo(datosColectivo());

    await colectivoService.actualizarColectivo(creado.id, { descripcion: 'Merendero' });

    const guardado = await colectivoService.obtenerColectivo(creado.id);
    expect(guardado.descripcion).toBe('Merendero');
    expect(guardado.nombre).toBe('Almas Caritativas');
    expect(guardado.tipoColectivo).toBe('ONG');
  });

  test('una localidad nueva se resuelve y vuelve con los nombres', async () => {
    const creado = await colectivoService.crearColectivo(datosColectivo());

    const colectivo = await colectivoService.actualizarColectivo(creado.id, {
      localidadId: LOCALIDAD_ID,
    });

    expect(ubicacionesService.resolverUbicacion).toHaveBeenCalledWith(LOCALIDAD_ID);
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
  });

  test('sin cambiar la localidad, la respuesta igual trae los nombres', async () => {
    const creado = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );
    ubicacionesService.resolverUbicacion.mockClear();

    const colectivo = await colectivoService.actualizarColectivo(creado.id, { nombre: 'Otro' });

    expect(ubicacionesService.resolverUbicacion).not.toHaveBeenCalled();
    expect(colectivo.ubicacion.localidadNombre).toBe('La Floresta');
  });

  test('localidadId en null borra la ubicación', async () => {
    const creado = await colectivoService.crearColectivo(
      datosColectivo({ localidadId: LOCALIDAD_ID })
    );

    await colectivoService.actualizarColectivo(creado.id, { localidadId: null });

    expect((await colectivoService.obtenerColectivo(creado.id)).ubicacion).toBeNull();
  });

  test('falla si la localidad no existe y no cambia nada', async () => {
    const creado = await colectivoService.crearColectivo(datosColectivo());
    ubicacionesService.resolverUbicacion.mockImplementation(() => {
      throw new DatosInvalidosError('No existe la localidad');
    });

    await expect(
      colectivoService.actualizarColectivo(creado.id, {
        nombre: 'Otro',
        localidadId: ID_INEXISTENTE,
      })
    ).rejects.toThrow(DatosInvalidosError);

    expect((await colectivoService.obtenerColectivo(creado.id)).nombre).toBe('Almas Caritativas');
  });

  test('lanza NotFoundError si el colectivo no existe', async () => {
    await expect(
      colectivoService.actualizarColectivo(ID_INEXISTENTE, { nombre: 'Otro' })
    ).rejects.toThrow(NotFoundError);
  });
});

describe('listarColectivos con q', () => {
  beforeEach(async () => {
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'Comedor Alegre' }));
    await colectivoService.crearColectivo(datosColectivo({ nombre: 'Asociación Niños Felices' }));
  });

  const nombres = ({ resultados }) => resultados.map((c) => c.nombre).sort();

  test('busca en el nombre sin distinguir mayúsculas ni acentos', async () => {
    expect(nombres(await colectivoService.listarColectivos({ q: 'comedor' }))).toEqual([
      'Comedor Alegre',
    ]);
    expect(nombres(await colectivoService.listarColectivos({ q: 'NINOS' }))).toEqual([
      'Asociación Niños Felices',
    ]);
  });

  test('no busca en la descripción', async () => {
    expect((await colectivoService.listarColectivos({ q: 'ayudar' })).total).toBe(0);
  });

  test('sin q devuelve todos', async () => {
    expect((await colectivoService.listarColectivos()).total).toBe(2);
  });
});
