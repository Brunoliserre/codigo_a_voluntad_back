import { describe, expect, test } from '@jest/globals';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Estado } from '../../src/domain/proyecto/estado.js';

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  ...extra,
});

const perfil = (id, descripcion) => ({ id, descripcion });
const logro = (porcentajeConcrecion, fecha) => ({ porcentajeConcrecion, fecha });

describe('Proyecto', () => {
  test('se crea en estado ACTIVO por defecto', () => {
    const proyecto = new Proyecto(datosProyecto());

    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.estaFinalizado()).toBe(false);
  });

  test('arranca sin perfiles, colaboraciones ni logros si no se indican', () => {
    const proyecto = new Proyecto(datosProyecto());

    expect(proyecto.perfiles).toEqual([]);
    expect(proyecto.colaboraciones).toEqual([]);
    expect(proyecto.logros).toEqual([]);
  });

  describe('finalizar', () => {
    test('cambia el estado a FINALIZADO', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.finalizar();

      expect(proyecto.estado).toBe(Estado.FINALIZADO);
      expect(proyecto.estaFinalizado()).toBe(true);
    });

    test('es idempotente: finalizar un proyecto ya finalizado no rompe nada', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.finalizar();
      proyecto.finalizar();

      expect(proyecto.estado).toBe(Estado.FINALIZADO);
    });
  });

  describe('estaFinalizado', () => {
    test('devuelve false para un proyecto recién creado', () => {
      expect(new Proyecto(datosProyecto()).estaFinalizado()).toBe(false);
    });

    test('devuelve true si se crea directamente con estado FINALIZADO (ej: datos de seed)', () => {
      const proyecto = new Proyecto(datosProyecto({ estado: Estado.FINALIZADO }));

      expect(proyecto.estaFinalizado()).toBe(true);
    });
  });

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const proyecto = new Proyecto(datosProyecto());

      expect(proyecto.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    test('cada instancia tiene un id distinto', () => {
      expect((new Proyecto(datosProyecto())).id).not.toBe((new Proyecto(datosProyecto())).id);
    });
  });

  describe('cargarColaboracion', () => {
    test('agrega la colaboración a la lista', () => {
      const proyecto = new Proyecto(datosProyecto());
      const colaboracion = { id: 1 };

      proyecto.cargarColaboracion(colaboracion);

      expect(proyecto.colaboraciones).toEqual([colaboracion]);
    });

    test('conserva el orden de carga al agregar varias colaboraciones', () => {
      const proyecto = new Proyecto(datosProyecto());
      const primera = { id: 1 };
      const segunda = { id: 2 };

      proyecto.cargarColaboracion(primera);
      proyecto.cargarColaboracion(segunda);

      expect(proyecto.colaboraciones).toEqual([primera, segunda]);
    });
  });

  describe('cargarPerfil', () => {
    test('agrega el perfil a la lista', () => {
      const proyecto = new Proyecto(datosProyecto());
      const tester = perfil(1, 'Tester');

      proyecto.cargarPerfil(tester);

      expect(proyecto.perfiles).toEqual([tester]);
    });

    test('un proyecto puede tener varios perfiles', () => {
      const proyecto = new Proyecto(datosProyecto());
      const tester = perfil(1, 'Tester');
      const analista = perfil(2, 'Analista de datos');

      proyecto.cargarPerfil(tester);
      proyecto.cargarPerfil(analista);

      expect(proyecto.perfiles).toEqual([tester, analista]);
    });
  });

  describe('buscarPerfil', () => {
    test('devuelve el perfil con el id indicado', () => {
      const tester = perfil(1, 'Tester');
      const analista = perfil(2, 'Analista de datos');
      const proyecto = new Proyecto(datosProyecto({ perfiles: [tester, analista] }));

      expect(proyecto.buscarPerfil(2)).toBe(analista);
    });

    test('devuelve null si el perfil no existe', () => {
      const proyecto = new Proyecto(datosProyecto({ perfiles: [perfil(1, 'Tester')] }));

      expect(proyecto.buscarPerfil(99)).toBeNull();
    });

    test('devuelve null si el proyecto no tiene perfiles', () => {
      expect(new Proyecto(datosProyecto()).buscarPerfil(1)).toBeNull();
    });
  });

  describe('quitarPerfil', () => {
    test('saca el perfil indicado y conserva los demás', () => {
      const tester = perfil(1, 'Tester');
      const analista = perfil(2, 'Analista de datos');
      const proyecto = new Proyecto(datosProyecto({ perfiles: [tester, analista] }));

      proyecto.quitarPerfil(1);

      expect(proyecto.perfiles).toEqual([analista]);
    });

    test('no cambia nada si el perfil no existe', () => {
      const tester = perfil(1, 'Tester');
      const proyecto = new Proyecto(datosProyecto({ perfiles: [tester] }));

      proyecto.quitarPerfil(99);

      expect(proyecto.perfiles).toEqual([tester]);
    });
  });

  describe('cargarLogro', () => {
    test('agrega el logro a la lista', () => {
      const proyecto = new Proyecto(datosProyecto());
      const primerLogro = logro(30, new Date('2026-03-01'));

      proyecto.cargarLogro(primerLogro);

      expect(proyecto.logros).toEqual([primerLogro]);
    });
  });

  describe('porcentajeActual', () => {
    test('es 0 si todavía no se cargó ningún logro', () => {
      expect(new Proyecto(datosProyecto()).porcentajeActual()).toBe(0);
    });

    test('devuelve el porcentaje del único logro cargado', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.cargarLogro(logro(30, new Date('2026-03-01')));

      expect(proyecto.porcentajeActual()).toBe(30);
    });

    test('devuelve el porcentaje del logro más reciente', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.cargarLogro(logro(30, new Date('2026-03-01')));
      proyecto.cargarLogro(logro(65, new Date('2026-04-15')));

      expect(proyecto.porcentajeActual()).toBe(65);
    });
  });

  describe('convocatoria', () => {
    const hoy = new Date('2026-11-10T12:00:00Z');

    test('nace con la búsqueda abierta y sin fecha de cierre', () => {
      const proyecto = new Proyecto(datosProyecto());

      expect(proyecto.busquedaAbierta).toBe(true);
      expect(proyecto.busquedaHasta).toBeNull();
    });

    test('acepta postulaciones si está activo, con la búsqueda abierta y sin fecha de cierre', () => {
      expect(new Proyecto(datosProyecto()).aceptaPostulaciones(hoy)).toBe(true);
    });

    test('no acepta postulaciones con la búsqueda cerrada', () => {
      const proyecto = new Proyecto(datosProyecto({ busquedaAbierta: false }));

      expect(proyecto.aceptaPostulaciones(hoy)).toBe(false);
    });

    test('acepta postulaciones hasta la fecha de cierre inclusive', () => {
      const proyecto = new Proyecto(datosProyecto({ busquedaHasta: hoy }));

      expect(proyecto.aceptaPostulaciones(hoy)).toBe(true);
      expect(proyecto.aceptaPostulaciones(new Date('2026-11-10T11:00:00Z'))).toBe(true);
    });

    test('no acepta postulaciones después de la fecha de cierre', () => {
      const proyecto = new Proyecto(datosProyecto({ busquedaHasta: hoy }));

      expect(proyecto.aceptaPostulaciones(new Date('2026-11-10T12:00:01Z'))).toBe(false);
    });

    test.each([Estado.FINALIZADO, Estado.PAUSADO, Estado.CANCELADO])(
      'no acepta postulaciones si el proyecto está %s, aunque la búsqueda esté abierta',
      (estado) => {
        const proyecto = new Proyecto(datosProyecto({ estado }));

        expect(proyecto.aceptaPostulaciones(hoy)).toBe(false);
      }
    );

    test('cerrar la búsqueda conserva la fecha de cierre', () => {
      const proyecto = new Proyecto(datosProyecto({ busquedaHasta: hoy }));

      proyecto.cerrarBusqueda();

      expect(proyecto.busquedaAbierta).toBe(false);
      expect(proyecto.busquedaHasta).toEqual(hoy);
    });

    test('abrir la búsqueda sin fecha quita la fecha de cierre anterior', () => {
      const proyecto = new Proyecto(
        datosProyecto({ busquedaAbierta: false, busquedaHasta: hoy })
      );

      proyecto.abrirBusqueda();

      expect(proyecto.busquedaAbierta).toBe(true);
      expect(proyecto.busquedaHasta).toBeNull();
    });

    test('abrir la búsqueda con fecha la fija como nuevo cierre', () => {
      const proyecto = new Proyecto(datosProyecto({ busquedaAbierta: false }));

      proyecto.abrirBusqueda(hoy);

      expect(proyecto.busquedaAbierta).toBe(true);
      expect(proyecto.busquedaHasta).toEqual(hoy);
    });
  });
});

describe('cambiarDatos', () => {
  test('cambia solo los campos presentes y null borra un enlace', () => {
    const proyecto = new Proyecto(
      datosProyecto({ enlaceSistema: 'https://a.org', enlaceCodigoFuente: 'https://git.org' })
    );

    proyecto.cambiarDatos({ titulo: 'Huerta', enlaceCodigoFuente: null });

    expect(proyecto.titulo).toBe('Huerta');
    expect(proyecto.enlaceCodigoFuente).toBeNull();
    expect(proyecto.enlaceSistema).toBe('https://a.org');
    expect(proyecto.descripcion).toBe('Necesitamos una web para difundir la causa');
  });

  test('ignora los campos que no son datos editables', () => {
    const proyecto = new Proyecto(datosProyecto());

    proyecto.cambiarDatos({
      estado: Estado.FINALIZADO,
      colectivoId: 'otro',
      busquedaAbierta: false,
    });

    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.colectivoId).toBeNull();
    expect(proyecto.busquedaAbierta).toBe(true);
  });
});

describe('cambiarBusqueda', () => {
  const HASTA = new Date('2026-12-31T23:59:59Z');
  const OTRA = new Date('2027-06-30T23:59:59Z');
  const conBusqueda = (abierta) =>
    new Proyecto(datosProyecto({ busquedaAbierta: abierta, busquedaHasta: HASTA }));

  test('cerrar conserva la fecha', () => {
    const proyecto = conBusqueda(true);

    proyecto.cambiarBusqueda({ abierta: false });

    expect(proyecto.busquedaAbierta).toBe(false);
    expect(proyecto.busquedaHasta).toEqual(HASTA);
  });

  test('reabrir sin fecha conserva la guardada', () => {
    const proyecto = conBusqueda(false);

    proyecto.cambiarBusqueda({ abierta: true });

    expect(proyecto.busquedaAbierta).toBe(true);
    expect(proyecto.busquedaHasta).toEqual(HASTA);
  });

  test('reabrir con hasta en null la deja sin fecha', () => {
    const proyecto = conBusqueda(false);

    proyecto.cambiarBusqueda({ abierta: true, hasta: null });

    expect(proyecto.busquedaAbierta).toBe(true);
    expect(proyecto.busquedaHasta).toBeNull();
  });

  test('cambiar solo la fecha no abre una convocatoria cerrada', () => {
    const proyecto = conBusqueda(false);

    proyecto.cambiarBusqueda({ hasta: OTRA });

    expect(proyecto.busquedaAbierta).toBe(false);
    expect(proyecto.busquedaHasta).toEqual(OTRA);
  });

  test('cambiar solo la fecha de una abierta la deja abierta', () => {
    const proyecto = conBusqueda(true);

    proyecto.cambiarBusqueda({ hasta: OTRA });

    expect(proyecto.busquedaAbierta).toBe(true);
    expect(proyecto.busquedaHasta).toEqual(OTRA);
  });
});

describe('busquedaVencida', () => {
  const HOY = new Date('2026-11-10T12:00:00Z');
  const proyectoCon = (busquedaAbierta, busquedaHasta) =>
    new Proyecto(datosProyecto({ busquedaAbierta, busquedaHasta }));

  test.each([
    ['abierta con la fecha pasada', true, new Date('2026-11-09T00:00:00Z'), true],
    ['abierta con la fecha justo hoy', true, HOY, false],
    ['abierta con la fecha por venir', true, new Date('2026-12-31T00:00:00Z'), false],
    ['abierta sin fecha', true, null, false],
    ['cerrada con la fecha pasada', false, new Date('2026-11-09T00:00:00Z'), false],
  ])('%s: %s', (_caso, abierta, hasta, esperado) => {
    expect(proyectoCon(abierta, hasta).busquedaVencida(HOY)).toBe(esperado);
  });
});
