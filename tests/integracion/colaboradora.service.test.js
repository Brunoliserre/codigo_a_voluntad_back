import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ConsentimientoInconsistenteError } from '../../src/errors/ConsentimientoInconsistenteError.js';
import { SinMediosDeContactoError } from '../../src/errors/SinMediosDeContactoError.js';
import { SinIdentificacionError } from '../../src/errors/SinIdentificacionError.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  mediosDeContacto: [{ tipo: 'EMAIL', valor: 'devanonima@mail.com' }],
  ...extra,
});

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

describe('crearColaboradora', () => {
  test('crea una colaboradora con los datos indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(colaboradora.nickname).toBe('superDev123');
    expect(colaboradora.habilidades).toEqual([]);
  });

  test('permite registrarse con nombre y apellido en lugar de nickname', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: undefined, nombre: 'Pepe', apellido: 'Lui' })
    );

    expect(colaboradora.nombre).toBe('Pepe');
    expect(colaboradora.nombreVisible).toBe('Pepe Lui');
  });

  test('guarda los medios de contacto indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(colaboradora.mediosDeContacto).toHaveLength(1);
    expect(colaboradora.mediosDeContacto[0].tipo).toBe('EMAIL');
    expect(colaboradora.mediosDeContacto[0].valor).toBe('devanonima@mail.com');
  });

  test('asocia las habilidades indicadas por id', async () => {
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });

    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ habilidadIds: [react.id] })
    );

    expect(colaboradora.habilidades).toEqual([react]);
  });

  test('falla si alguna habilidad indicada no existe', async () => {
    await expect(
      colaboradoraService.crearColaboradora(datosColaboradora({ habilidadIds: [ID_INEXISTENTE] }))
    ).rejects.toThrow(DatosInvalidosError);
  });

  test('construye los pronombres indicados', async () => {
    const colaboradora = await colaboradoraService.crearColaboradora(
      datosColaboradora({ pronombres: [{ pronombre: 'EL' }] })
    );

    expect(colaboradora.pronombres).toHaveLength(1);
    expect(colaboradora.pronombres[0].pronombre).toBe('EL');
  });
});

describe('obtenerColaboradora', () => {
  test('devuelve la colaboradora creada', async () => {
    const creada = await colaboradoraService.crearColaboradora(datosColaboradora());

    expect(await colaboradoraService.obtenerColaboradora(creada.id)).toEqual(creada);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colaboradoraService.obtenerColaboradora(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('listarColaboradoras con q', () => {
  beforeEach(async () => {
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });
    await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: 'devReact', habilidadIds: [react.id] })
    );
    await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: undefined, nombre: 'Ana', apellido: 'Muñoz' })
    );
    await colaboradoraService.crearColaboradora(
      datosColaboradora({ nickname: 'tester', presentacion: 'Me gusta el diseño web' })
    );
  });

  const nombres = (pagina) => pagina.resultados.map((c) => c.nombreVisible).sort();

  test.each([
    ['por nickname', 'REACT', ['devReact']],
    ['por apellido, sin acentos', 'munoz', ['Ana Muñoz']],
    ['por nombre', 'ana', ['Ana Muñoz']],
    ['por presentación', 'diseno', ['tester']],
    ['sin coincidencias', 'python', []],
  ])('busca %s', async (_caso, q, esperadas) => {
    const pagina = await colaboradoraService.listarColaboradoras({ q });

    expect(nombres(pagina)).toEqual(esperadas);
    expect(pagina.total).toBe(esperadas.length);
  });

  test('se combina con las habilidades', async () => {
    const conReact = await colaboradoraService.listarColaboradoras({
      q: 'dev',
      habilidades: ['desarrollo_web_react'],
    });
    const otraHabilidad = await colaboradoraService.listarColaboradoras({
      q: 'tester',
      habilidades: ['desarrollo_web_react'],
    });

    expect(nombres(conReact)).toEqual(['devReact']);
    expect(otraHabilidad.total).toBe(0);
  });
});

describe('listarColaboradoras', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await colaboradoraService.listarColaboradoras()).toEqual({
      resultados: [],
      pagina: 1,
      limite: 10,
      total: 0,
    });
  });

  test('devuelve todas las colaboradoras creadas', async () => {
    await colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'unoA' }));
    await colaboradoraService.crearColaboradora(datosColaboradora({ nickname: 'dosB' }));

    const { resultados: colaboradoras, total } = await colaboradoraService.listarColaboradoras();

    expect(colaboradoras).toHaveLength(2);
    expect(total).toBe(2);
    expect(colaboradoras.map((c) => c.nickname).sort()).toEqual(['dosB', 'unoA']);
  });

  describe('filtrando por habilidades', () => {
    beforeEach(async () => {
      const react = await habilidadService.crearHabilidad({
        titulo: 'Desarrollo Web React',
        descripcion: 'React',
      });
      const python = await habilidadService.crearHabilidad({
        titulo: 'Desarrollo Python',
        descripcion: 'Python',
      });
      await colaboradoraService.crearColaboradora(
        datosColaboradora({ nickname: 'conReact', habilidadIds: [react.id] })
      );
      await colaboradoraService.crearColaboradora(
        datosColaboradora({ nickname: 'conPython', habilidadIds: [python.id] })
      );
    });

    const nicknames = async (habilidades) =>
      (await colaboradoraService.listarColaboradoras({ habilidades })).resultados
        .map((c) => c.nickname)
        .sort();

    test('devuelve solo las que tienen alguna de las habilidades', async () => {
      expect(await nicknames(['desarrollo_web_react'])).toEqual(['conReact']);
    });

    test('con varias habilidades alcanza con tener una', async () => {
      expect(await nicknames(['desarrollo_web_react', 'desarrollo_python'])).toEqual([
        'conPython',
        'conReact',
      ]);
    });

    test('un código inexistente no coincide con nada', async () => {
      expect(await nicknames(['no_existe'])).toEqual([]);
    });

    test('pagina los resultados filtrados', async () => {
      const filtros = { habilidades: ['desarrollo_web_react', 'desarrollo_python'], limite: 1 };

      const primera = await colaboradoraService.listarColaboradoras({ ...filtros, pagina: 1 });
      const segunda = await colaboradoraService.listarColaboradoras({ ...filtros, pagina: 2 });

      expect(primera.resultados.map((c) => c.nickname)).toEqual(['conPython']);
      expect(segunda.resultados.map((c) => c.nickname)).toEqual(['conReact']);
    });

    test('con orden antiguos pagina en el orden de alta', async () => {
      const filtros = {
        habilidades: ['desarrollo_web_react', 'desarrollo_python'],
        limite: 1,
        orden: 'antiguos',
      };

      const primera = await colaboradoraService.listarColaboradoras({ ...filtros, pagina: 1 });
      const segunda = await colaboradoraService.listarColaboradoras({ ...filtros, pagina: 2 });

      expect(primera.resultados.map((c) => c.nickname)).toEqual(['conReact']);
      expect(segunda.resultados.map((c) => c.nickname)).toEqual(['conPython']);
    });

    test('el total cuenta todas las que cumplen el filtro, no solo las de la página', async () => {
      const filtrada = await colaboradoraService.listarColaboradoras({
        habilidades: ['desarrollo_web_react'],
        limite: 1,
      });
      const sinFiltro = await colaboradoraService.listarColaboradoras({ limite: 1 });

      expect(filtrada.total).toBe(1);
      expect(sinFiltro.resultados).toHaveLength(1);
      expect(sinFiltro.total).toBe(2);
    });
  });
});

describe('actualizarColaboradora', () => {
  test('persiste los cambios de consentimiento y de medio preferido', async () => {
    const creada = await colaboradoraService.crearColaboradora(
      datosColaboradora({
        aceptaMensajesInternos: true,
        mediosDeContacto: [
          { tipo: 'EMAIL', valor: 'ana@mail.com' },
          { tipo: 'SMS', valor: '+5491100000000' },
        ],
      })
    );

    await colaboradoraService.actualizarColaboradora(creada.id, {
      aceptaNotificacionesExternas: true,
      medioPreferido: 'SMS',
    });

    const guardada = await colaboradoraService.obtenerColaboradora(creada.id);
    expect(guardada.aceptaMensajesInternos).toBe(true);
    expect(guardada.aceptaNotificacionesExternas).toBe(true);
    expect(guardada.medioPreferido).toBe('SMS');
  });

  test('un rechazo deja la colaboradora guardada sin cambios', async () => {
    const creada = await colaboradoraService.crearColaboradora(
      datosColaboradora({ aceptaMensajesInternos: true, aceptaNotificacionesExternas: true })
    );

    await expect(
      colaboradoraService.actualizarColaboradora(creada.id, { aceptaMensajesInternos: false })
    ).rejects.toThrow(ConsentimientoInconsistenteError);

    const guardada = await colaboradoraService.obtenerColaboradora(creada.id);
    expect(guardada.aceptaMensajesInternos).toBe(true);
    expect(guardada.aceptaNotificacionesExternas).toBe(true);
  });

  test('rechaza activar lo externo si no tiene medios de contacto', async () => {
    const creada = await colaboradoraService.crearColaboradora(
      datosColaboradora({ aceptaMensajesInternos: true, mediosDeContacto: [] })
    );

    await expect(
      colaboradoraService.actualizarColaboradora(creada.id, { aceptaNotificacionesExternas: true })
    ).rejects.toThrow(SinMediosDeContactoError);

    expect(
      (await colaboradoraService.obtenerColaboradora(creada.id)).aceptaNotificacionesExternas
    ).toBe(false);
  });

  test('lanza NotFoundError si la colaboradora no existe', async () => {
    await expect(
      colaboradoraService.actualizarColaboradora(ID_INEXISTENTE, { aceptaMensajesInternos: true })
    ).rejects.toThrow(NotFoundError);
  });

  test('persiste los datos del perfil y las listas reemplazadas', async () => {
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });
    const creada = await colaboradoraService.crearColaboradora(
      datosColaboradora({ cuentaGithub: 'dev-gh' })
    );

    await colaboradoraService.actualizarColaboradora(creada.id, {
      presentacion: 'Backend con Node',
      cuentaGithub: null,
      mediosDeContacto: [{ tipo: 'WHATSAPP', valor: '+5491100000000' }],
      pronombres: [{ pronombre: 'OTRO', otroPronombre: 'elle' }],
      habilidadIds: [react.id],
    });

    const guardada = await colaboradoraService.obtenerColaboradora(creada.id);
    expect(guardada.presentacion).toBe('Backend con Node');
    expect(guardada.cuentaGithub).toBeNull();
    expect(guardada.nickname).toBe('superDev123');
    expect(guardada.mediosDeContacto).toEqual([
      expect.objectContaining({ tipo: 'WHATSAPP', valor: '+5491100000000' }),
    ]);
    expect(guardada.pronombres).toEqual([
      expect.objectContaining({ pronombre: 'OTRO', otroPronombre: 'elle' }),
    ]);
    expect(guardada.habilidades.map((h) => h.id)).toEqual([react.id]);
  });

  test('una lista vacía vacía la lista guardada', async () => {
    const creada = await colaboradoraService.crearColaboradora(datosColaboradora());

    await colaboradoraService.actualizarColaboradora(creada.id, { mediosDeContacto: [] });

    expect((await colaboradoraService.obtenerColaboradora(creada.id)).mediosDeContacto).toEqual([]);
  });

  test('borrar el nickname sin nombre completo falla y no cambia nada', async () => {
    const creada = await colaboradoraService.crearColaboradora(datosColaboradora());

    await expect(
      colaboradoraService.actualizarColaboradora(creada.id, { nickname: null, presentacion: 'x' })
    ).rejects.toThrow(SinIdentificacionError);

    const guardada = await colaboradoraService.obtenerColaboradora(creada.id);
    expect(guardada.nickname).toBe('superDev123');
    expect(guardada.presentacion).toBeNull();
  });

  test('habilidades inexistentes fallan con DatosInvalidosError y no cambian nada', async () => {
    const creada = await colaboradoraService.crearColaboradora(datosColaboradora());

    await expect(
      colaboradoraService.actualizarColaboradora(creada.id, { habilidadIds: [ID_INEXISTENTE] })
    ).rejects.toThrow(DatosInvalidosError);

    expect((await colaboradoraService.obtenerColaboradora(creada.id)).habilidades).toEqual([]);
  });
});
