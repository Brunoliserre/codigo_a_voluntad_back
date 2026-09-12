import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraController from '../../src/controllers/colaboradora.controller.js';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
import * as habilidadesRepo from '../../src/repositories/habilidad.repository.js';
import { createMockNext, createMockRes } from '../helpers/http-mocks.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  datoContacto: 'devanonima@mail.com',
  ...extra,
});

beforeEach(() => {
  colaboradorasRepo._reset();
  habilidadesRepo._reset();
});

describe('crear', () => {
  test('responde 201 con la colaboradora creada', () => {
    const res = createMockRes();
    const next = createMockNext();

    colaboradoraController.crear({ body: datosColaboradora() }, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ id: 1, nickname: 'superDev123' }));
    expect(next).not.toHaveBeenCalled();
  });

  test('delega el error al middleware si falta el dato de contacto', () => {
    const res = createMockRes();
    const next = createMockNext();

    colaboradoraController.crear(
      { body: datosColaboradora({ datoContacto: undefined }) },
      res,
      next
    );

    expect(next).toHaveBeenCalledWith(expect.any(DatosInvalidosError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('obtener', () => {
  test('responde 200 con la colaboradora si existe', () => {
    const resCrear = createMockRes();
    colaboradoraController.crear({ body: datosColaboradora() }, resCrear, createMockNext());
    const creada = resCrear.json.mock.calls[0][0];

    const res = createMockRes();
    const next = createMockNext();

    colaboradoraController.obtener({ params: { id: String(creada.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(creada);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    colaboradoraController.obtener({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('listar', () => {
  test('responde 200 con la lista de colaboradoras', () => {
    colaboradoraController.crear({ body: datosColaboradora() }, createMockRes(), createMockNext());

    const res = createMockRes();
    colaboradoraController.listar({}, res, createMockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({ nickname: 'superDev123' }),
    ]);
  });
});
