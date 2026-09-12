import { beforeEach, describe, expect, test } from '@jest/globals';
import * as habilidadController from '../../src/controllers/habilidad.controller.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { createMockNext, createMockRes } from '../helpers/http-mocks.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';

const datosHabilidad = (extra = {}) => ({
  titulo: 'Desarrollador Backend',
  descripcion: 'Desarrollador especializado en backend',
  ...extra,
});

beforeEach(() => {
  habilidadesRepo._reset();
});

describe('crear', () => {
  test('responde 201 con la habilidad creada', () => {
    const res = createMockRes();
    const next = createMockNext();

    habilidadController.crear({ body: datosHabilidad() }, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, titulo: 'Desarrollador Backend' })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('delega el error al middleware si falta el título', () => {
    const res = createMockRes();
    const next = createMockNext();

    habilidadController.crear({ body: datosHabilidad({ titulo: undefined }) }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(DatosInvalidosError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('obtener', () => {
  test('responde 200 con la habilidad si existe', () => {
    const resCrear = createMockRes();
    habilidadController.crear({ body: datosHabilidad() }, resCrear, createMockNext());
    const creada = resCrear.json.mock.calls[0][0];

    const res = createMockRes();
    const next = createMockNext();

    habilidadController.obtener({ params: { id: String(creada.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(creada);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    habilidadController.obtener({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('listar', () => {
  test('responde 200 con la lista de habilidades', () => {
    habilidadController.crear({ body: datosHabilidad() }, createMockRes(), createMockNext());

    const res = createMockRes();
    habilidadController.listar({}, res, createMockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({ titulo: 'Desarrollador Backend' }),
    ]);
  });
});
