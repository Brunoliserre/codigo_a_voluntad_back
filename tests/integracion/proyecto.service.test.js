import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../../src/errors/ReferenciaInexistenteError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368eb9e0b812efccffff';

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

    expect(proyecto.id).toMatch(/^[0-9a-f]{24}$/);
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
    expect(proyecto.perfiles[0].id).toMatch(/^[0-9a-f]{24}$/);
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

  test('falla si el proyecto ya está finalizado', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(proyectoService.finalizarProyecto(proyecto.id)).rejects.toThrow(
      ProyectoFinalizadoError
    );
  });

  test('lanza NotFoundError si el proyecto no existe', async () => {
    await expect(proyectoService.finalizarProyecto(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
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
    expect(await proyectoService.listarProyectos()).toEqual([]);
  });

  test('devuelve todos los proyectos creados', async () => {
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Uno' }));
    await proyectoService.crearProyecto(datosProyecto({ titulo: 'Dos' }));

    const proyectos = await proyectoService.listarProyectos();

    expect(proyectos).toHaveLength(2);
    expect(proyectos.map((proyecto) => proyecto.titulo).sort()).toEqual(['Dos', 'Uno']);
  });
});
