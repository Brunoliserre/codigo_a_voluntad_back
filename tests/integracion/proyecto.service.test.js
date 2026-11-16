import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { ReferenciaInexistenteError } from '../../src/errors/ReferenciaInexistenteError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { FechaDeCierreVencidaError } from '../../src/errors/FechaDeCierreVencidaError.js';
import { PerfilConColaboracionesError } from '../../src/errors/PerfilConColaboracionesError.js';
import { CupoMenorQueAceptadasError } from '../../src/errors/CupoMenorQueAceptadasError.js';
import { ProyectoModificadoError } from '../../src/errors/ProyectoModificadoError.js';
import { Logro } from '../../src/domain/proyecto/logro.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let colectivo;
let react;

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();

  react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });

  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
});

const datosPerfil = (extra = {}) => ({
  descripcion: 'Desarrollo del frontend',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [react.id],
  habilidadesOpcionalesIds: [],
  ...extra,
});

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  colectivoId: colectivo.id,
  perfiles: [datosPerfil()],
  ...extra,
});

describe('crearProyecto', () => {
  test('crea un proyecto con los datos indicados', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    expect(proyecto.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(proyecto.titulo).toBe('Sitio web institucional');
    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.colectivoId).toBe(colectivo.id);
  });

  test('un proyecto nuevo arranca sin logros y con cero por ciento de avance', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    expect(proyecto.logros).toEqual([]);
    expect(proyecto.porcentajeActual()).toBe(0);
  });

  test('crea los perfiles con sus habilidades requeridas', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    expect(proyecto.perfiles).toHaveLength(1);
    expect(proyecto.perfiles[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(proyecto.perfiles[0].habilidadesRequeridas).toEqual([react]);
  });

  test('falla si el colectivo no existe', async () => {
    await expect(
      proyectoService.crearProyecto(datosProyecto({ colectivoId: ID_INEXISTENTE }))
    ).rejects.toThrow(ReferenciaInexistenteError);
  });

  test('falla si una habilidad de un perfil no existe', async () => {
    const datos = datosProyecto({
      perfiles: [datosPerfil({ habilidadesRequeridasIds: [ID_INEXISTENTE] })],
    });

    await expect(proyectoService.crearProyecto(datos)).rejects.toThrow();
  });
});

describe('finalizarProyecto', () => {
  test('marca el proyecto como finalizado', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    await proyectoService.finalizarProyecto(creado.id);

    const proyecto = await proyectoService.obtenerProyecto(creado.id);
    expect(proyecto.estaFinalizado()).toBe(true);
  });

  test('volver a finalizarlo devuelve el proyecto sin cambiarlo', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());
    await proyectoService.finalizarProyecto(proyecto.id);

    const otraVez = await proyectoService.finalizarProyecto(proyecto.id);

    expect(otraVez.estaFinalizado()).toBe(true);
    expect((await proyectoService.obtenerProyecto(proyecto.id)).titulo).toBe(
      'Sitio web institucional'
    );
  });

  test('lanza NotFoundError si el proyecto no existe', async () => {
    await expect(proyectoService.finalizarProyecto(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });
});

describe('actualizarProyecto', () => {
  test('persiste solo los campos enviados', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ enlaceSistema: 'https://comedor.org' })
    );

    await proyectoService.actualizarProyecto(creado.id, { titulo: 'Sitio del comedor' });

    const proyecto = await proyectoService.obtenerProyecto(creado.id);
    expect(proyecto.titulo).toBe('Sitio del comedor');
    expect(proyecto.descripcion).toBe('Necesitamos una web para difundir la causa');
    expect(proyecto.enlaceSistema).toBe('https://comedor.org');
    expect(proyecto.estaFinalizado()).toBe(false);
  });

  test('un enlace en null se borra', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ enlaceCodigoFuente: 'https://github.com/comedor/web' })
    );

    await proyectoService.actualizarProyecto(creado.id, { enlaceCodigoFuente: null });

    expect((await proyectoService.obtenerProyecto(creado.id)).enlaceCodigoFuente).toBeNull();
  });

  test('con estado FINALIZADO finaliza el proyecto', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    const proyecto = await proyectoService.actualizarProyecto(creado.id, {
      estado: Estado.FINALIZADO,
    });

    expect(proyecto.estaFinalizado()).toBe(true);
    expect((await proyectoService.obtenerProyecto(creado.id)).estaFinalizado()).toBe(true);
  });

  test('puede editar y finalizar en el mismo pedido', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    await proyectoService.actualizarProyecto(creado.id, {
      descripcion: 'Quedó terminado',
      estado: Estado.FINALIZADO,
    });

    const proyecto = await proyectoService.obtenerProyecto(creado.id);
    expect(proyecto.descripcion).toBe('Quedó terminado');
    expect(proyecto.estaFinalizado()).toBe(true);
  });

  test.each([
    ['editar el título', { titulo: 'Otro' }],
    ['borrar un enlace', { enlaceSistema: null }],
    ['volver a finalizarlo editando algo más', { estado: Estado.FINALIZADO, titulo: 'Otro' }],
  ])('un proyecto finalizado no permite %s y no cambia nada', async (_caso, cambios) => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ enlaceSistema: 'https://comedor.org' })
    );
    await proyectoService.finalizarProyecto(creado.id);

    await expect(proyectoService.actualizarProyecto(creado.id, cambios)).rejects.toThrow(
      ProyectoFinalizadoError
    );

    const proyecto = await proyectoService.obtenerProyecto(creado.id);
    expect(proyecto.titulo).toBe('Sitio web institucional');
    expect(proyecto.enlaceSistema).toBe('https://comedor.org');
  });

  test('lanza NotFoundError si el proyecto no existe', async () => {
    await expect(
      proyectoService.actualizarProyecto(ID_INEXISTENTE, { titulo: 'Otro' })
    ).rejects.toThrow(NotFoundError);
  });
});

describe('actualizarPerfil: búsqueda', () => {
  const FUTURA = new Date('2099-12-31T23:59:59Z');
  const PASADA = new Date('2020-01-01T00:00:00Z');

  const crearConPerfil = async (extraPerfil = {}) => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil(extraPerfil)] })
    );
    return { proyectoId: creado.id, perfilId: creado.perfiles[0].id };
  };

  const perfilGuardado = async (proyectoId, perfilId) =>
    proyectoService.obtenerPerfil(proyectoId, perfilId);

  test('un perfil nuevo nace con la búsqueda abierta y sin fecha de cierre', async () => {
    const { proyectoId, perfilId } = await crearConPerfil();

    const perfil = await perfilGuardado(proyectoId, perfilId);

    expect(perfil.busquedaAbierta).toBe(true);
    expect(perfil.busquedaHasta).toBeNull();
  });

  test('cerrar la búsqueda del único perfil se persiste y el proyecto deja de aceptar postulaciones', async () => {
    const { proyectoId, perfilId } = await crearConPerfil();

    await proyectoService.actualizarPerfil(proyectoId, perfilId, { busquedaAbierta: false });

    expect((await perfilGuardado(proyectoId, perfilId)).busquedaAbierta).toBe(false);
    expect((await proyectoService.obtenerProyecto(proyectoId)).aceptaPostulaciones()).toBe(false);
  });

  test('cerrar la búsqueda de un perfil no cierra la de los demás', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil(), datosPerfil({ descripcion: 'Backend' })] })
    );
    const [frontend, backend] = creado.perfiles;

    await proyectoService.actualizarPerfil(creado.id, frontend.id, { busquedaAbierta: false });

    const proyecto = await proyectoService.obtenerProyecto(creado.id);
    expect(proyecto.buscarPerfil(frontend.id).aceptaPostulaciones()).toBe(false);
    expect(proyecto.buscarPerfil(backend.id).aceptaPostulaciones()).toBe(true);
    expect(proyecto.aceptaPostulaciones()).toBe(true);
  });

  test('reabrir conserva la fecha guardada', async () => {
    const { proyectoId, perfilId } = await crearConPerfil({
      busquedaAbierta: false,
      busquedaHasta: FUTURA,
    });

    await proyectoService.actualizarPerfil(proyectoId, perfilId, { busquedaAbierta: true });

    const perfil = await perfilGuardado(proyectoId, perfilId);
    expect(perfil.busquedaAbierta).toBe(true);
    expect(perfil.busquedaHasta).toEqual(FUTURA);
  });

  test('reabrir una vencida con busquedaHasta en null la deja sin fecha', async () => {
    const { proyectoId, perfilId } = await crearConPerfil({
      busquedaAbierta: false,
      busquedaHasta: PASADA,
    });

    await proyectoService.actualizarPerfil(proyectoId, perfilId, {
      busquedaAbierta: true,
      busquedaHasta: null,
    });

    const perfil = await perfilGuardado(proyectoId, perfilId);
    expect(perfil.busquedaHasta).toBeNull();
    expect(perfil.aceptaPostulaciones()).toBe(true);
  });

  test.each([
    ['mandar una fecha pasada', {}, { busquedaHasta: PASADA }],
    [
      'reabrir con la fecha guardada vencida',
      { busquedaAbierta: false, busquedaHasta: PASADA },
      { busquedaAbierta: true },
    ],
  ])('%s falla con FechaDeCierreVencidaError y no cambia nada', async (_caso, inicial, cambios) => {
    const { proyectoId, perfilId } = await crearConPerfil(inicial);

    await expect(
      proyectoService.actualizarPerfil(proyectoId, perfilId, {
        descripcion: 'Otra descripción',
        ...cambios,
      })
    ).rejects.toThrow(FechaDeCierreVencidaError);

    const perfil = await perfilGuardado(proyectoId, perfilId);
    expect(perfil.descripcion).toBe('Desarrollo del frontend');
    expect(perfil.busquedaAbierta).toBe(inicial.busquedaAbierta ?? true);
  });

  test('una fecha pasada con la búsqueda cerrada se acepta', async () => {
    const { proyectoId, perfilId } = await crearConPerfil();

    await proyectoService.actualizarPerfil(proyectoId, perfilId, {
      busquedaAbierta: false,
      busquedaHasta: PASADA,
    });

    expect((await perfilGuardado(proyectoId, perfilId)).busquedaHasta).toEqual(PASADA);
  });

  test('un perfil con la búsqueda vencida igual puede cambiar la descripción', async () => {
    const { proyectoId, perfilId } = await crearConPerfil({ busquedaHasta: PASADA });

    await proyectoService.actualizarPerfil(proyectoId, perfilId, { descripcion: 'Otra' });

    expect((await perfilGuardado(proyectoId, perfilId)).descripcion).toBe('Otra');
  });

  test('un proyecto finalizado no permite cambiar la búsqueda de un perfil', async () => {
    const { proyectoId, perfilId } = await crearConPerfil();
    await proyectoService.finalizarProyecto(proyectoId);

    await expect(
      proyectoService.actualizarPerfil(proyectoId, perfilId, { busquedaAbierta: false })
    ).rejects.toThrow(ProyectoFinalizadoError);
  });
});

describe('listarProyectos con aceptaPostulaciones', () => {
  const FUTURA = new Date('2099-12-31T23:59:59Z');
  const PASADA = new Date('2020-01-01T00:00:00Z');

  // Uno de cada caso: reciben postulaciones hoy los abiertos y el que tiene algún perfil abierto
  beforeEach(async () => {
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Abierto sin fecha' }));
    await proyectoService.crearProyecto(
      datosProyecto({
        titulo: 'Abierto en fecha',
        perfiles: [datosPerfil({ busquedaHasta: FUTURA })],
      })
    );
    await proyectoService.crearProyecto(
      datosProyecto({ titulo: 'Vencido', perfiles: [datosPerfil({ busquedaHasta: PASADA })] })
    );
    await proyectoService.crearProyecto(
      datosProyecto({ titulo: 'Cerrado', perfiles: [datosPerfil({ busquedaAbierta: false })] })
    );
    await proyectoService.crearProyecto(
      datosProyecto({
        titulo: 'Con un perfil abierto y otro cerrado',
        perfiles: [
          datosPerfil({ busquedaAbierta: false }),
          datosPerfil({ descripcion: 'Backend' }),
        ],
      })
    );
    const finalizado = await proyectoService.crearProyecto(datosProyecto({ titulo: 'Finalizado' }));
    await proyectoService.finalizarProyecto(finalizado.id);
  });

  const titulos = (pagina) => pagina.resultados.map((p) => p.titulo).sort();

  test('true devuelve los que hoy reciben postulaciones, con el total', async () => {
    const pagina = await proyectoService.listarProyectos({ aceptaPostulaciones: true });

    expect(titulos(pagina)).toEqual([
      'Abierto en fecha',
      'Abierto sin fecha',
      'Con un perfil abierto y otro cerrado',
    ]);
    expect(pagina.total).toBe(3);
    pagina.resultados.forEach((p) => expect(p.aceptaPostulaciones()).toBe(true));
  });

  test('false devuelve el resto', async () => {
    const pagina = await proyectoService.listarProyectos({ aceptaPostulaciones: false });

    expect(titulos(pagina)).toEqual(['Cerrado', 'Finalizado', 'Vencido']);
    expect(pagina.total).toBe(3);
  });

  test('se combina con el estado', async () => {
    const pagina = await proyectoService.listarProyectos({
      estado: Estado.FINALIZADO,
      aceptaPostulaciones: true,
    });

    expect(pagina).toMatchObject({ resultados: [], total: 0 });
  });

  test('se combina con el colectivo y la paginación', async () => {
    const pagina = await proyectoService.listarProyectosDeColectivo(colectivo.id, {
      aceptaPostulaciones: true,
      limite: 1,
    });

    expect(pagina.resultados).toHaveLength(1);
    expect(pagina.total).toBe(3);
  });
});

describe('listarProyectos con q', () => {
  beforeEach(async () => {
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Sitio web institucional' }));
    await proyectoService.crearProyecto(
      datosProyecto({ titulo: 'Turnos', descripcion: 'Agenda para el comedor de Córdoba' })
    );
    await proyectoService.crearProyecto(
      datosProyecto({ titulo: 'Taller de C++', descripcion: 'Clases para chicos' })
    );
    await proyectoService.crearProyecto(
      datosProyecto({
        titulo: 'Inventario',
        descripcion: 'Planilla para el stock',
        perfiles: [datosPerfil({ busquedaAbierta: false })],
      })
    );
  });

  const titulos = (pagina) => pagina.resultados.map((p) => p.titulo).sort();

  test.each([
    ['en el título', 'web', ['Sitio web institucional']],
    ['en la descripción', 'comedor', ['Turnos']],
    ['sin distinguir mayúsculas', 'INVENTARIO', ['Inventario']],
    ['sin distinguir acentos', 'cordoba', ['Turnos']],
    ['con mayúsculas y acentos', 'CÓRDOBA', ['Turnos']],
    ['con caracteres especiales, literal', 'c++', ['Taller de C++']],
    ['sin coincidencias', 'huerta', []],
  ])('busca %s', async (_caso, q, esperados) => {
    expect(titulos(await proyectoService.listarProyectos({ q }))).toEqual(esperados);
  });

  // "para" está en las cuatro descripciones; Inventario tiene la búsqueda cerrada
  test('se combina con los demás filtros y el total cuenta solo los que coinciden', async () => {
    const pagina = await proyectoService.listarProyectos({ q: 'para', aceptaPostulaciones: true });

    expect(titulos(pagina)).toEqual(['Sitio web institucional', 'Taller de C++', 'Turnos']);
    expect(pagina.total).toBe(3);
  });

  test('pagina los resultados', async () => {
    const pagina = await proyectoService.listarProyectos({ q: 'para', limite: 1 });

    expect(pagina.resultados).toHaveLength(1);
    expect(pagina.total).toBe(4);
  });
});

describe('obtenerProyecto', () => {
  test('devuelve el proyecto creado', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    expect((await proyectoService.obtenerProyecto(creado.id)).id).toBe(creado.id);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(proyectoService.obtenerProyecto(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });
});

describe('listarProyectos', () => {
  test('devuelve lista vacía cuando no hay ninguno', async () => {
    expect(await proyectoService.listarProyectos()).toEqual({
      resultados: [],
      pagina: 1,
      limite: 10,
      total: 0,
    });
  });

  test('devuelve todos los proyectos creados', async () => {
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Uno' }));
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Dos' }));

    const { resultados: proyectos, total } = await proyectoService.listarProyectos();

    expect(proyectos).toHaveLength(2);
    expect(total).toBe(2);
    expect(proyectos.map((proyecto) => proyecto.titulo).sort()).toEqual(['Dos', 'Uno']);
  });

  describe('filtrando por habilidades y estado', () => {
    beforeEach(async () => {
      const python = await habilidadService.crearHabilidad({
        titulo: 'Desarrollo Python',
        descripcion: 'Python',
      });
      await proyectoService.crearProyecto(datosProyecto({ titulo: 'Con React' }));
      await proyectoService.crearProyecto(
        datosProyecto({
          titulo: 'Con Python',
          perfiles: [datosPerfil({ habilidadesRequeridasIds: [python.id] })],
        })
      );
      const finalizado = await proyectoService.crearProyecto(
        datosProyecto({ titulo: 'Con React finalizado' })
      );
      await proyectoService.finalizarProyecto(finalizado.id);
    });

    const titulos = async (filtros) =>
      (await proyectoService.listarProyectos(filtros)).resultados.map((p) => p.titulo).sort();

    test('devuelve los que requieren alguna de las habilidades', async () => {
      expect(await titulos({ habilidades: ['desarrollo_web_react'] })).toEqual([
        'Con React',
        'Con React finalizado',
      ]);
    });

    test('combinado con el estado deja afuera los finalizados', async () => {
      expect(
        await titulos({ habilidades: ['desarrollo_web_react'], estado: Estado.ACTIVO })
      ).toEqual(['Con React']);
    });

    test('solo por estado', async () => {
      expect(await titulos({ estado: Estado.FINALIZADO })).toEqual(['Con React finalizado']);
    });

    test('un código inexistente no coincide con nada', async () => {
      expect(await titulos({ habilidades: ['no_existe'] })).toEqual([]);
    });

    test('pagina los resultados del más nuevo al más viejo por defecto', async () => {
      const pagina = async (numero) =>
        (await proyectoService.listarProyectos({ pagina: numero, limite: 2 })).resultados.map(
          (p) => p.titulo
        );

      expect(await pagina(1)).toEqual(['Con React finalizado', 'Con Python']);
      expect(await pagina(2)).toEqual(['Con React']);
      expect(await pagina(3)).toEqual([]);
    });

    test('con orden antiguos pagina en el orden en que se crearon', async () => {
      const pagina = async (numero) =>
        (
          await proyectoService.listarProyectos({ pagina: numero, limite: 2, orden: 'antiguos' })
        ).resultados.map((p) => p.titulo);

      expect(await pagina(1)).toEqual(['Con React', 'Con Python']);
      expect(await pagina(2)).toEqual(['Con React finalizado']);
    });

    test('el total cuenta todos los que cumplen el filtro, no solo los de la página', async () => {
      const todos = await proyectoService.listarProyectos({ limite: 2 });
      const activos = await proyectoService.listarProyectos({ estado: Estado.ACTIVO, limite: 1 });

      expect(todos.total).toBe(3);
      expect(activos.resultados).toHaveLength(1);
      expect(activos.total).toBe(2);
    });
  });
});

describe('listarProyectosDeColectivo', () => {
  const otroColectivo = () =>
    colectivoService.crearColectivo({
      nombre: 'Comedor Alegre',
      descripcion: 'Comidas para el barrio',
      tipoColectivo: 'ONG',
    });

  test('devuelve y cuenta solo los proyectos del colectivo', async () => {
    const otro = await otroColectivo();
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Propio 1' }));
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Propio 2' }));
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Ajeno', colectivoId: otro.id }));

    const { resultados, total } = await proyectoService.listarProyectosDeColectivo(colectivo.id);

    expect(resultados.map((p) => p.titulo).sort()).toEqual(['Propio 1', 'Propio 2']);
    expect(total).toBe(2);
  });

  test('combina el colectivo con los demás filtros y la paginación', async () => {
    const finalizado = await proyectoService.crearProyecto(datosProyecto({ titulo: 'Viejo' }));
    await proyectoService.finalizarProyecto(finalizado.id);
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Activo 1' }));
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Activo 2' }));

    const pagina = await proyectoService.listarProyectosDeColectivo(colectivo.id, {
      estado: Estado.ACTIVO,
      limite: 1,
    });

    expect(pagina.resultados).toHaveLength(1);
    expect(pagina.total).toBe(2);
  });

  test('un colectivo sin proyectos devuelve la página vacía', async () => {
    const otro = await otroColectivo();

    const pagina = await proyectoService.listarProyectosDeColectivo(otro.id);

    expect(pagina).toMatchObject({ resultados: [], total: 0 });
  });

  test('lanza NotFoundError si el colectivo no existe', async () => {
    await expect(proyectoService.listarProyectosDeColectivo(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('cupo y búsqueda', () => {
  test('un perfil sin datos de búsqueda nace abierto, sin fecha de cierre y sin cupo', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    const perfil = (await proyectoService.obtenerProyecto(creado.id)).perfiles[0];

    expect(perfil.busquedaAbierta).toBe(true);
    expect(perfil.busquedaHasta).toBeNull();
    expect(perfil.cupo).toBeNull();
  });

  test('persiste el cupo y la búsqueda de cada perfil', async () => {
    const hasta = new Date('2026-12-31T23:59:59Z');
    const creado = await proyectoService.crearProyecto(
      datosProyecto({
        perfiles: [
          datosPerfil({ cupo: 2, busquedaAbierta: false, busquedaHasta: hasta }),
          datosPerfil({ descripcion: 'Backend' }),
        ],
      })
    );

    const proyecto = await proyectoService.obtenerProyecto(creado.id);

    expect(proyecto.perfiles.map((p) => p.cupo)).toEqual([2, null]);
    expect(proyecto.perfiles.map((p) => p.busquedaAbierta)).toEqual([false, true]);
    expect(proyecto.perfiles.map((p) => p.busquedaHasta)).toEqual([hasta, null]);
  });

  test('agregar un perfil con la búsqueda cerrada la persiste', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    const perfil = await proyectoService.agregarPerfil(
      creado.id,
      datosPerfil({ descripcion: 'Diseño', busquedaAbierta: false })
    );

    const guardado = await proyectoService.obtenerPerfil(creado.id, perfil.id);
    expect(guardado.busquedaAbierta).toBe(false);
  });

  test('agregar un perfil con cupo lo persiste', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    const perfil = await proyectoService.agregarPerfil(creado.id, datosPerfil({ cupo: 3 }));

    expect((await proyectoService.obtenerPerfil(creado.id, perfil.id)).cupo).toBe(3);
  });

  test('actualizarPerfil cambia el cupo y con null lo quita', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil({ cupo: 2 })] })
    );
    const perfilId = creado.perfiles[0].id;

    await proyectoService.actualizarPerfil(creado.id, perfilId, { cupo: 5 });
    expect((await proyectoService.obtenerPerfil(creado.id, perfilId)).cupo).toBe(5);

    await proyectoService.actualizarPerfil(creado.id, perfilId, { cupo: null });
    expect((await proyectoService.obtenerPerfil(creado.id, perfilId)).cupo).toBeNull();
  });

  test('actualizarPerfil no baja el cupo por debajo de las colaboraciones aceptadas', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil({ cupo: 2 })] })
    );
    const perfilId = creado.perfiles[0].id;
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname: 'dev',
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'dev@mail.com' }],
      habilidadIds: [react.id],
    });
    const postulacion = await colaboracionService.postular({
      proyectoId: creado.id,
      perfilId,
      colaboradoraId: colaboradora.id,
    });
    await colaboracionService.aceptar(postulacion.id);

    await expect(
      proyectoService.actualizarPerfil(creado.id, perfilId, { cupo: 0 })
    ).rejects.toThrow(CupoMenorQueAceptadasError);

    await proyectoService.actualizarPerfil(creado.id, perfilId, { cupo: 1 });
    expect((await proyectoService.obtenerPerfil(creado.id, perfilId)).cupo).toBe(1);
  });

  test('actualizarPerfil sin cupo no toca el que ya tenía', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil({ cupo: 2 })] })
    );
    const perfilId = creado.perfiles[0].id;

    await proyectoService.actualizarPerfil(creado.id, perfilId, { descripcion: 'Tester' });

    expect((await proyectoService.obtenerPerfil(creado.id, perfilId)).cupo).toBe(2);
  });
});

describe('actualizarPerfil', () => {
  test('persiste solo los campos enviados', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const perfilId = creado.perfiles[0].id;

    await proyectoService.actualizarPerfil(creado.id, perfilId, {
      descripcion: 'Tester',
      compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 3 },
    });

    const perfil = await proyectoService.obtenerPerfil(creado.id, perfilId);
    expect(perfil.id).toBe(perfilId);
    expect(perfil.descripcion).toBe('Tester');
    expect(perfil.compromiso).toEqual({ unidad: 'HORAS_MENSUALES', cantidad: 3 });
    expect(perfil.modalidades).toEqual(['GRATUITA']);
    expect(perfil.habilidadesRequeridas).toEqual([react]);
  });

  test('reemplaza las habilidades requeridas', async () => {
    const python = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Python',
      descripcion: 'Python',
    });
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const perfilId = creado.perfiles[0].id;

    await proyectoService.actualizarPerfil(creado.id, perfilId, {
      habilidadesRequeridasIds: [python.id],
    });

    const perfil = await proyectoService.obtenerPerfil(creado.id, perfilId);
    expect(perfil.habilidadesRequeridas).toEqual([python]);
  });

  test('no toca los demás perfiles del proyecto', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil(), datosPerfil({ descripcion: 'Backend' })] })
    );

    await proyectoService.actualizarPerfil(creado.id, creado.perfiles[0].id, {
      descripcion: 'Tester',
    });

    const perfiles = await proyectoService.listarPerfiles(creado.id);
    expect(perfiles.map((p) => p.descripcion)).toEqual(['Tester', 'Backend']);
  });

  test('con una habilidad inexistente falla y no cambia nada', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const perfilId = creado.perfiles[0].id;

    await expect(
      proyectoService.actualizarPerfil(creado.id, perfilId, {
        descripcion: 'Tester',
        habilidadesRequeridasIds: [ID_INEXISTENTE],
      })
    ).rejects.toThrow(DatosInvalidosError);

    const perfil = await proyectoService.obtenerPerfil(creado.id, perfilId);
    expect(perfil.descripcion).toBe('Desarrollo del frontend');
  });

  test('falla si el proyecto está finalizado', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    await proyectoService.finalizarProyecto(creado.id);

    await expect(
      proyectoService.actualizarPerfil(creado.id, creado.perfiles[0].id, { descripcion: 'Tester' })
    ).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('lanza NotFoundError si el perfil no existe en el proyecto', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    await expect(
      proyectoService.actualizarPerfil(creado.id, ID_INEXISTENTE, { descripcion: 'Tester' })
    ).rejects.toThrow(NotFoundError);
  });
});

describe('quitarPerfil', () => {
  test('quita un perfil sin colaboraciones', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil(), datosPerfil({ descripcion: 'Backend' })] })
    );

    await proyectoService.quitarPerfil(creado.id, creado.perfiles[0].id);

    const perfiles = await proyectoService.listarPerfiles(creado.id);
    expect(perfiles.map((p) => p.descripcion)).toEqual(['Backend']);
  });

  test('falla si el perfil tiene colaboraciones y lo deja en el proyecto', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const perfilId = creado.perfiles[0].id;
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname: 'devReact',
      habilidadIds: [react.id],
    });
    await colaboracionService.postular({
      proyectoId: creado.id,
      perfilId,
      colaboradoraId: colaboradora.id,
    });

    await expect(proyectoService.quitarPerfil(creado.id, perfilId)).rejects.toThrow(
      PerfilConColaboracionesError
    );
    expect((await proyectoService.listarPerfiles(creado.id)).map((p) => p.id)).toEqual([perfilId]);
  });

  test('las colaboraciones de otro perfil no impiden quitarlo', async () => {
    const creado = await proyectoService.crearProyecto(
      datosProyecto({ perfiles: [datosPerfil(), datosPerfil({ descripcion: 'Backend' })] })
    );
    const [conColaboracion, sinColaboracion] = creado.perfiles;
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname: 'devReact',
      habilidadIds: [react.id],
    });
    await colaboracionService.postular({
      proyectoId: creado.id,
      perfilId: conColaboracion.id,
      colaboradoraId: colaboradora.id,
    });

    await proyectoService.quitarPerfil(creado.id, sinColaboracion.id);

    const perfiles = await proyectoService.listarPerfiles(creado.id);
    expect(perfiles.map((p) => p.id)).toEqual([conColaboracion.id]);
  });
});

describe('logros', () => {
  test('obtenerLogro devuelve el logro cargado', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const cargado = await proyectoService.agregarLogro(creado.id, {
      descripcion: 'Primer prototipo',
      porcentajeConcrecion: 30,
    });

    const logro = await proyectoService.obtenerLogro(creado.id, cargado.id);

    expect(logro.descripcion).toBe('Primer prototipo');
    expect(logro.porcentajeConcrecion).toBe(30);
  });

  test('obtenerLogro lanza NotFoundError si el logro no existe', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    await expect(proyectoService.obtenerLogro(creado.id, ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });

  test('actualizarLogro persiste solo los campos enviados', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const cargado = await proyectoService.agregarLogro(creado.id, {
      descripcion: 'Primer prototipo',
      porcentajeConcrecion: 30,
    });

    await proyectoService.actualizarLogro(creado.id, cargado.id, { porcentajeConcrecion: 55 });

    const logro = await proyectoService.obtenerLogro(creado.id, cargado.id);
    expect(logro.porcentajeConcrecion).toBe(55);
    expect(logro.descripcion).toBe('Primer prototipo');
    expect((await proyectoService.obtenerProyecto(creado.id)).porcentajeActual()).toBe(55);
  });

  test('actualizarLogro lanza NotFoundError si el logro no existe', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    await expect(
      proyectoService.actualizarLogro(creado.id, ID_INEXISTENTE, { porcentajeConcrecion: 55 })
    ).rejects.toThrow(NotFoundError);
  });
});

describe('ediciones simultáneas', () => {
  test('cada guardado sube la versión del proyecto', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    expect(creado.version).toBe(1);

    await proyectoService.actualizarProyecto(creado.id, { titulo: 'Otro título' });

    expect((await proyectoService.obtenerProyecto(creado.id)).version).toBe(2);
  });

  test('una edición que leyó el proyecto antes de que lo finalizaran no lo vuelve a ACTIVO', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    // B lee el proyecto (ACTIVO) para agregarle un logro...
    const copiaDeB = await proyectoService.obtenerProyecto(creado.id);
    // ...mientras A lo finaliza
    await proyectoService.finalizarProyecto(creado.id);

    copiaDeB.cargarLogro(new Logro({ descripcion: 'Primer prototipo', porcentajeConcrecion: 30 }));
    await expect(proyectoService.guardar(copiaDeB)).rejects.toThrow(ProyectoModificadoError);

    const guardado = await proyectoService.obtenerProyecto(creado.id);
    expect(guardado.estaFinalizado()).toBe(true);
    expect(guardado.logros).toEqual([]);
  });

  test('de dos ediciones sobre la misma lectura, la segunda no pisa a la primera', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const copiaA = await proyectoService.obtenerProyecto(creado.id);
    const copiaB = await proyectoService.obtenerProyecto(creado.id);

    copiaA.cambiarDatos({ titulo: 'Título de A' });
    await proyectoService.guardar(copiaA);
    copiaB.cambiarDatos({ descripcion: 'Descripción de B' });

    await expect(proyectoService.guardar(copiaB)).rejects.toThrow(ProyectoModificadoError);
    const guardado = await proyectoService.obtenerProyecto(creado.id);
    expect(guardado.titulo).toBe('Título de A');
    expect(guardado.descripcion).not.toBe('Descripción de B');
  });

  test('si la finalización pierde la carrera, no cierra ninguna colaboración', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname: 'dev',
      habilidadIds: [react.id],
    });
    const postulacion = await colaboracionService.postular({
      proyectoId: creado.id,
      perfilId: creado.perfiles[0].id,
      colaboradoraId: colaboradora.id,
    });
    await colaboracionService.aceptar(postulacion.id);
    // Otro pedido guarda el proyecto entre la lectura y el guardado de la finalización
    const copiaVieja = await proyectoService.obtenerProyecto(creado.id);
    await proyectoService.actualizarProyecto(creado.id, { titulo: 'Cambió en el medio' });
    copiaVieja.finalizar();

    await expect(proyectoService.guardar(copiaVieja)).rejects.toThrow(ProyectoModificadoError);
    expect((await colaboracionService.obtenerColaboracion(postulacion.id)).estado).toBe('ACEPTADA');
    expect((await proyectoService.obtenerProyecto(creado.id)).estaFinalizado()).toBe(false);
  });
});
