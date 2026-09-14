import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboracionesRepo from '../../src/repositories/colaboracion.repository.js';
import * as proyectosRepo from '../../src/repositories/proyecto.repository.js';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../../src/errors/HabilidadIncompatibleError.js';

let colectivo;
let react;
let python;
let proyecto;
let colaboradora;

beforeEach(() => {
  colaboracionesRepo._reset();
  proyectosRepo._reset();
  colaboradorasRepo._reset();
  colectivosRepo._reset();
  habilidadesRepo._reset();

  react = habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });

  python = habilidadService.crearHabilidad({
    titulo: 'Desarrollo Python',
    descripcion: 'Python',
  });

  colectivo = colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });

  proyecto = proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
    modalidades: ['GRATUITA'],
    habilidadIds: [react.id],
    colectivoId: colectivo.id,
  });

  colaboradora = colaboradoraService.crearColaboradora({
    nickname: 'superDev123',
    datoContacto: 'superdev@mail.com',
    habilidadIds: [react.id],
  });
});

describe('crearColaboracion', () => {
  test('anota a la colaboradora cuando tiene una habilidad requerida', () => {
    const colaboracion = colaboracionService.crearColaboracion({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
    });

    expect(colaboracion.id).toBe(1);
    expect(colaboracion.proyecto).toBe(proyecto);
    expect(colaboracion.colaboradora).toBe(colaboradora);
    expect(colaboracion.fechaInicio).toBeInstanceOf(Date);
  });

  test('registra la colaboración en el proyecto y en la colaboradora', () => {
    const colaboracion = colaboracionService.crearColaboracion({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
    });

    expect(proyecto.colaboraciones).toEqual([colaboracion]);
    expect(colaboradora.colaboraciones).toEqual([colaboracion]);
  });

  test('no permite anotarse si no tiene ninguna habilidad requerida', () => {
    const otraColaboradora = colaboradoraService.crearColaboradora({
      nickname: 'pythonista',
      datoContacto: 'pythonista@mail.com',
      habilidadIds: [python.id],
    });

    expect(() =>
      colaboracionService.crearColaboracion({
        proyectoId: proyecto.id,
        colaboradoraId: otraColaboradora.id,
      })
    ).toThrow(HabilidadIncompatibleError);
  });

  test('no permite anotarse a un proyecto finalizado', () => {
    proyectoService.finalizarProyecto(proyecto.id);

    expect(() =>
      colaboracionService.crearColaboracion({
        proyectoId: proyecto.id,
        colaboradoraId: colaboradora.id,
      })
    ).toThrow(ProyectoFinalizadoError);
  });

  test('falla si el proyecto no existe', () => {
    expect(() =>
      colaboracionService.crearColaboracion({ proyectoId: 99, colaboradoraId: colaboradora.id })
    ).toThrow(NotFoundError);
  });

  test('falla si la colaboradora no existe', () => {
    expect(() =>
      colaboracionService.crearColaboracion({ proyectoId: proyecto.id, colaboradoraId: 99 })
    ).toThrow(NotFoundError);
  });

  test('falla si faltan los ids', () => {
    expect(() => colaboracionService.crearColaboracion({ proyectoId: proyecto.id })).toThrow(
      DatosInvalidosError
    );
  });
});

describe('obtenerContacto', () => {
  test('devuelve el dato de contacto de la colaboradora', () => {
    const colaboracion = colaboracionService.crearColaboracion({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
    });

    expect(colaboracionService.obtenerContacto(colaboracion.id)).toBe('superdev@mail.com');
  });

  test('lanza NotFoundError si la colaboración no existe', () => {
    expect(() => colaboracionService.obtenerContacto(99)).toThrow(NotFoundError);
  });
});

describe('listarColaboraciones', () => {
  test('devuelve lista vacía cuando no hay ninguna', () => {
    expect(colaboracionService.listarColaboraciones()).toEqual([]);
  });
});
