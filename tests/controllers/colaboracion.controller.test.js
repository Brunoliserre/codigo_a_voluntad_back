import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboracionController from '../../src/controllers/colaboracion.controller.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectosRepo from '../../src/repositories/proyecto.repository.js';
import * as colaboracionesRepo from '../../src/repositories/colaboracion.repository.js';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
import { createMockNext, createMockRes } from '../helpers/http-mocks.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';
import { HabilidadIncompatibleError } from '../../src/errors/HabilidadIncompatibleError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

const seedProyecto = (habilidades = [], estado = Estado.ACTIVO) =>
  proyectosRepo.save(
    new Proyecto({
      titulo: 'Merendero solidario',
      descripcion: 'Armado de viandas para el barrio',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
      habilidades,
      estado,
    })
  );

const seedColaboradora = (habilidadIds = []) =>
  colaboradoraService.crearColaboradora({
    nickname: 'ana',
    datoContacto: 'ana@mail.com',
    habilidadIds,
  });

beforeEach(() => {
  proyectosRepo._reset();
  colaboracionesRepo._reset();
  colaboradorasRepo._reset();
  habilidadesRepo._reset();
});

describe('crear', () => {
  test('responde 201 si la colaboradora tiene una habilidad compatible', () => {
    const cocina = habilidadService.crearHabilidad({ titulo: 'Cocina', descripcion: 'x' });
    const proyecto = seedProyecto([cocina]);
    const colaboradora = seedColaboradora([cocina.id]);
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.crear(
      { body: { proyectoId: proyecto.id, colaboradoraId: colaboradora.id } },
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega HabilidadIncompatibleError si no comparte ninguna habilidad requerida', () => {
    const cocina = habilidadService.crearHabilidad({ titulo: 'Cocina', descripcion: 'x' });
    const programacion = habilidadService.crearHabilidad({ titulo: 'Programación', descripcion: 'y' });
    const proyecto = seedProyecto([cocina]);
    const colaboradora = seedColaboradora([programacion.id]);
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.crear(
      { body: { proyectoId: proyecto.id, colaboradoraId: colaboradora.id } },
      res,
      next
    );

    expect(next).toHaveBeenCalledWith(expect.any(HabilidadIncompatibleError));
    expect(res.status).not.toHaveBeenCalled();
  });

  test('delega ProyectoFinalizadoError si el proyecto ya está cerrado', () => {
    const cocina = habilidadService.crearHabilidad({ titulo: 'Cocina', descripcion: 'x' });
    const proyecto = seedProyecto([cocina], Estado.FINALIZADO);
    const colaboradora = seedColaboradora([cocina.id]);
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.crear(
      { body: { proyectoId: proyecto.id, colaboradoraId: colaboradora.id } },
      res,
      next
    );

    expect(next).toHaveBeenCalledWith(expect.any(ProyectoFinalizadoError));
    expect(res.status).not.toHaveBeenCalled();
  });

  test('delega DatosInvalidosError si faltan los ids', () => {
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.crear({ body: {} }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(DatosInvalidosError));
    expect(res.status).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si el proyecto no existe', () => {
    const colaboradora = seedColaboradora();
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.crear(
      { body: { proyectoId: 99, colaboradoraId: colaboradora.id } },
      res,
      next
    );

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
  });
});

describe('obtener', () => {
  test('responde 200 con la colaboración si existe', () => {
    const cocina = habilidadService.crearHabilidad({ titulo: 'Cocina', descripcion: 'x' });
    const proyecto = seedProyecto([cocina]);
    const colaboradora = seedColaboradora([cocina.id]);
    const resCrear = createMockRes();
    colaboracionController.crear(
      { body: { proyectoId: proyecto.id, colaboradoraId: colaboradora.id } },
      resCrear,
      createMockNext()
    );
    const creada = resCrear.json.mock.calls[0][0];

    const res = createMockRes();
    const next = createMockNext();
    colaboracionController.obtener({ params: { id: String(creada.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(creada);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    colaboracionController.obtener({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
  });
});

describe('listar', () => {
  test('responde 200 con la lista de colaboraciones', () => {
    const cocina = habilidadService.crearHabilidad({ titulo: 'Cocina', descripcion: 'x' });
    const proyecto = seedProyecto([cocina]);
    const colaboradora = seedColaboradora([cocina.id]);
    colaboracionController.crear(
      { body: { proyectoId: proyecto.id, colaboradoraId: colaboradora.id } },
      createMockRes(),
      createMockNext()
    );

    const res = createMockRes();
    colaboracionController.listar({}, res, createMockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([expect.objectContaining({ id: 1 })]);
  });
});
