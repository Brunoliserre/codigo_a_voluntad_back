import { beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectosRepo from '../../src/repositories/proyecto.repository.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { Estado } from '../../src/domain/proyecto/estado.js';

let colectivo;

beforeEach(async () => {
  proyectosRepo._reset();
  colectivosRepo._reset();
  habilidadesRepo._reset();

  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
});

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  colectivoId: colectivo.id,
  ...extra,
});

describe('crearProyecto', () => {
  test('crea un proyecto con los datos indicados', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    expect(proyecto.id).toBe(1);
    expect(proyecto.titulo).toBe('Sitio web institucional');
    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.colectivoId).toBe(colectivo.id);
  });

  test('carga el proyecto en el colectivo', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    expect(colectivo.proyectos).toEqual([proyecto]);
  });

  test('asocia las habilidades indicadas por id', async () => {
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });

    const proyecto = await proyectoService.crearProyecto(
      datosProyecto({ habilidadIds: [react.id] })
    );

    expect(proyecto.habilidades).toEqual([react]);
  });

  test('falla si el colectivo no existe', async () => {
    await expect(proyectoService.crearProyecto(datosProyecto({ colectivoId: 99 }))).rejects.toThrow(
      NotFoundError
    );
  });

  test('si no existen ni el colectivo ni las habilidades, informa primero el colectivo', async () => {
    await expect(
      proyectoService.crearProyecto(datosProyecto({ colectivoId: 99, habilidadIds: [99] }))
    ).rejects.toThrow(NotFoundError);
  });
});

describe('finalizarProyecto', () => {
  test('marca el proyecto como finalizado', async () => {
    const proyecto = await proyectoService.crearProyecto(datosProyecto());

    await proyectoService.finalizarProyecto(proyecto.id);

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
    await expect(proyectoService.finalizarProyecto(99)).rejects.toThrow(NotFoundError);
  });
});

describe('obtenerProyecto', () => {
  test('devuelve el proyecto creado', async () => {
    const creado = await proyectoService.crearProyecto(datosProyecto());

    expect(await proyectoService.obtenerProyecto(creado.id)).toBe(creado);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(proyectoService.obtenerProyecto(99)).rejects.toThrow(NotFoundError);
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

    expect(proyectos.map((p) => p.titulo)).toEqual(['Uno', 'Dos']);
  });
});
