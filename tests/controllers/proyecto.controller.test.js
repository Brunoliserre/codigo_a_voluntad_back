import { beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoController from '../../src/controllers/proyecto.controller.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as proyectosRepo from '../../src/repositories/proyecto.repository.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
import { createMockNext, createMockRes } from '../helpers/http-mocks.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';

const crearColectivoDePrueba = () =>
  colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });

const datosProyecto = (colectivoId, extra = {}) => ({
  titulo: 'Merendero solidario',
  descripcion: 'Armado de viandas para el barrio',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
  colectivoId,
  ...extra,
});

const seedProyecto = (extra = {}) =>
  proyectosRepo.save(
    new Proyecto({
      titulo: 'Merendero solidario',
      descripcion: 'Armado de viandas para el barrio',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
      ...extra,
    })
  );

beforeEach(() => {
  proyectosRepo._reset();
  colectivosRepo._reset();
});

describe('crear', () => {
  test('responde 201 con el proyecto creado', () => {
    const colectivo = crearColectivoDePrueba();
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.crear({ body: datosProyecto(colectivo.id) }, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega DatosInvalidosError si faltan datos', () => {
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.crear({ body: datosProyecto(undefined, { titulo: undefined }) }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(DatosInvalidosError));
    expect(res.status).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si el colectivo no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.crear({ body: datosProyecto(99) }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('obtener', () => {
  test('responde 200 con el proyecto si existe', () => {
    const proyecto = seedProyecto();
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.obtener({ params: { id: String(proyecto.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(proyecto);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.obtener({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
  });
});

describe('listar', () => {
  test('responde 200 con la lista de proyectos', () => {
    seedProyecto();
    const res = createMockRes();

    proyectoController.listar({}, res, createMockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([expect.objectContaining({ titulo: 'Merendero solidario' })]);
  });
});

describe('finalizar', () => {
  test('responde 200 con el proyecto finalizado', () => {
    const proyecto = seedProyecto();
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.finalizar({ params: { id: String(proyecto.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ estado: Estado.FINALIZADO }));
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si el proyecto no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    proyectoController.finalizar({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
  });
});
