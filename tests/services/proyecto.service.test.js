import { beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectosRepo from '../../src/repositories/proyecto.repository.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError';
import { NotFoundError } from '../../src/errors/NotFoundError';
import { Estado } from '../../src/domain/proyecto/estado';

let colectivo;

beforeEach(() => {
  proyectosRepo._reset();
  colectivosRepo._reset();
  habilidadesRepo._reset();

  colectivo = colectivoService.crearColectivo({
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
  test('crea un proyecto con los datos indicados', () => {
    const proyecto = proyectoService.crearProyecto(datosProyecto());

    expect(proyecto.id).toBe(1);
    expect(proyecto.titulo).toBe('Sitio web institucional');
    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.colectivoId).toBe(colectivo.id);
  });

  test('carga el proyecto en el colectivo', () => {
    const proyecto = proyectoService.crearProyecto(datosProyecto());

    expect(colectivo.proyectos).toEqual([proyecto]);
  });

  test('asocia las habilidades indicadas por id', () => {
    const react = habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });

    const proyecto = proyectoService.crearProyecto(datosProyecto({ habilidadIds: [react.id] }));

    expect(proyecto.habilidades).toEqual([react]);
  });

  test('falla si falta el título', () => {
    expect(() => proyectoService.crearProyecto(datosProyecto({ titulo: undefined }))).toThrow(
      DatosInvalidosError
    );
  });

  test('falla si el colectivo no existe', () => {
    expect(() => proyectoService.crearProyecto(datosProyecto({ colectivoId: 99 }))).toThrow(
      NotFoundError
    );
  });
});

describe('finalizarProyecto', () => {
  test('marca el proyecto como finalizado', () => {
    const proyecto = proyectoService.crearProyecto(datosProyecto());

    proyectoService.finalizarProyecto(proyecto.id);

    expect(proyecto.estaFinalizado()).toBe(true);
  });

  test('lanza NotFoundError si el proyecto no existe', () => {
    expect(() => proyectoService.finalizarProyecto(99)).toThrow(NotFoundError);
  });
});

describe('obtenerProyecto', () => {
  test('devuelve el proyecto creado', () => {
    const creado = proyectoService.crearProyecto(datosProyecto());

    expect(proyectoService.obtenerProyecto(creado.id)).toBe(creado);
  });

  test('lanza NotFoundError si no existe', () => {
    expect(() => proyectoService.obtenerProyecto(99)).toThrow(NotFoundError);
  });
});

describe('listarProyectos', () => {
  test('devuelve lista vacía cuando no hay ninguno', () => {
    expect(proyectoService.listarProyectos()).toEqual([]);
  });

  test('devuelve todos los proyectos creados', () => {
    proyectoService.crearProyecto(datosProyecto({ titulo: 'Uno' }));
    proyectoService.crearProyecto(datosProyecto({ titulo: 'Dos' }));

    expect(proyectoService.listarProyectos().map((p) => p.titulo)).toEqual(['Uno', 'Dos']);
  });
});
