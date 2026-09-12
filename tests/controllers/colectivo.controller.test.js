import { beforeEach, describe, expect, test } from '@jest/globals';
import * as colectivoController from '../../src/controllers/colectivo.controller.js';
import * as colectivosRepo from '../../src/repositories/colectivo.repository.js';
import { createMockNext, createMockRes } from '../helpers/http-mocks.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { DatosInvalidosError } from '../../src/errors/DatosInvalidosError.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Ayudamos sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

beforeEach(() => {
  colectivosRepo._reset();
});

describe('crear', () => {
  test('responde 201 con el colectivo creado', () => {
    const res = createMockRes();
    const next = createMockNext();

    colectivoController.crear({ body: datosColectivo() }, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, nombre: 'Almas Caritativas' })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('delega el error al middleware si faltan datos', () => {
    const res = createMockRes();
    const next = createMockNext();

    colectivoController.crear({ body: datosColectivo({ nombre: undefined }) }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(DatosInvalidosError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('obtener', () => {
  test('responde 200 con el colectivo si existe', () => {
    const resCrear = createMockRes();
    colectivoController.crear({ body: datosColectivo() }, resCrear, createMockNext());
    const creado = resCrear.json.mock.calls[0][0];

    const res = createMockRes();
    const next = createMockNext();

    colectivoController.obtener({ params: { id: String(creado.id) } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(creado);
    expect(next).not.toHaveBeenCalled();
  });

  test('delega NotFoundError si no existe', () => {
    const res = createMockRes();
    const next = createMockNext();

    colectivoController.obtener({ params: { id: '99' } }, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe('listar', () => {
  test('responde 200 con la lista de colectivos', () => {
    colectivoController.crear({ body: datosColectivo() }, createMockRes(), createMockNext());

    const res = createMockRes();
    colectivoController.listar({}, res, createMockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([expect.objectContaining({ nombre: 'Almas Caritativas' })]);
  });
});
