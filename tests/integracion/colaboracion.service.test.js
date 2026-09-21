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
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../../src/errors/HabilidadIncompatibleError.js';

let colectivo;
let react;
let python;
let proyecto;
let colaboradora;

beforeEach(async () => {
  colaboracionesRepo._reset();
  proyectosRepo._reset();
  colaboradorasRepo._reset();
  colectivosRepo._reset();
  habilidadesRepo._reset();

  react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });

  python = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Python',
    descripcion: 'Python',
  });

  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });

  proyecto = await proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
    modalidades: ['GRATUITA'],
    habilidadIds: [react.id],
    colectivoId: colectivo.id,
  });

  colaboradora = await colaboradoraService.crearColaboradora({
    nickname: 'superDev123',
    datoContacto: 'superdev@mail.com',
    habilidadIds: [react.id],
  });
});

const crearPythonista = () =>
  colaboradoraService.crearColaboradora({
    nickname: 'pythonista',
    datoContacto: 'pythonista@mail.com',
    habilidadIds: [python.id],
  });

describe('crearColaboracion', () => {
  test('anota a la colaboradora cuando tiene una habilidad requerida', async () => {
    const colaboracion = await colaboracionService.crearColaboracion({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
    });

    expect(colaboracion.id).toBe(1);
    expect(colaboracion.proyecto).toBe(proyecto);
    expect(colaboracion.colaboradora).toBe(colaboradora);
    expect(colaboracion.fechaInicio).toBeInstanceOf(Date);
  });

  test('registra la colaboración en el proyecto y en la colaboradora', async () => {
    const colaboracion = await colaboracionService.crearColaboracion({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
    });

    expect(proyecto.colaboraciones).toEqual([colaboracion]);
    expect(colaboradora.colaboraciones).toEqual([colaboracion]);
  });

  test('no permite anotarse si no tiene ninguna habilidad requerida', async () => {
    const otraColaboradora = await crearPythonista();

    await expect(
      colaboracionService.crearColaboracion({
        proyectoId: proyecto.id,
        colaboradoraId: otraColaboradora.id,
      })
    ).rejects.toThrow(HabilidadIncompatibleError);
  });

  test('no permite anotarse a un proyecto finalizado', async () => {
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(
      colaboracionService.crearColaboracion({
        proyectoId: proyecto.id,
        colaboradoraId: colaboradora.id,
      })
    ).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('un proyecto finalizado se informa antes que una habilidad incompatible', async () => {
    const otraColaboradora = await crearPythonista();
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(
      colaboracionService.crearColaboracion({
        proyectoId: proyecto.id,
        colaboradoraId: otraColaboradora.id,
      })
    ).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('falla si el proyecto no existe', async () => {
    await expect(
      colaboracionService.crearColaboracion({ proyectoId: 99, colaboradoraId: colaboradora.id })
    ).rejects.toThrow(NotFoundError);
  });

  test('falla si la colaboradora no existe', async () => {
    await expect(
      colaboracionService.crearColaboracion({ proyectoId: proyecto.id, colaboradoraId: 99 })
    ).rejects.toThrow(NotFoundError);
  });

  test('si no existen ni el proyecto ni la colaboradora, informa primero el proyecto', async () => {
    await expect(
      colaboracionService.crearColaboracion({ proyectoId: 99, colaboradoraId: 99 })
    ).rejects.toThrow('No existe el proyecto');
  });
});

const anotarColaboradora = () =>
  colaboracionService.crearColaboracion({
    proyectoId: proyecto.id,
    colaboradoraId: colaboradora.id,
  });

describe('obtenerColaboracion', () => {
  test('devuelve la colaboración creada', async () => {
    const creada = await anotarColaboradora();

    expect(await colaboracionService.obtenerColaboracion(creada.id)).toBe(creada);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colaboracionService.obtenerColaboracion(99)).rejects.toThrow(NotFoundError);
  });
});

describe('obtenerContacto', () => {
  test('devuelve el dato de contacto de la colaboradora', async () => {
    const colaboracion = await anotarColaboradora();

    expect(await colaboracionService.obtenerContacto(colaboracion.id)).toBe('superdev@mail.com');
  });

  test('lanza NotFoundError si la colaboración no existe', async () => {
    await expect(colaboracionService.obtenerContacto(99)).rejects.toThrow(NotFoundError);
  });
});

describe('listarColaboraciones', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await colaboracionService.listarColaboraciones()).toEqual([]);
  });

  test('devuelve las colaboraciones creadas', async () => {
    const creada = await anotarColaboradora();

    expect(await colaboracionService.listarColaboraciones()).toEqual([creada]);
  });
});
