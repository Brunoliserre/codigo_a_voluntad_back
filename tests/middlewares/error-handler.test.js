import { describe, expect, jest, test } from '@jest/globals';
import { errorHandler } from '../../src/middlewares/error-handler.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { createMockRes } from '../helpers/http-mocks.js';

describe('errorHandler', () => {
  test('traduce un AppError conocido a su statusCode y code', () => {
    const err = new NotFoundError('No existe el colectivo 99', 'COLECTIVO_NOT_FOUND');
    const res = createMockRes();

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'COLECTIVO_NOT_FOUND', message: 'No existe el colectivo 99', date: err.date },
    });
  });

  test('usa err.status como fallback cuando no hay statusCode (ej. body-parser)', () => {
    const err = Object.assign(new Error('JSON inválido'), { status: 400 });
    const res = createMockRes();

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('cae en 500 e INTERNAL_ERROR ante un error no controlado', () => {
    const err = new Error('boom inesperado');
    const res = createMockRes();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({ code: 'INTERNAL_ERROR', message: 'boom inesperado' }),
      })
    );
    expect(consoleSpy).toHaveBeenCalledWith(err);

    consoleSpy.mockRestore();
  });

  test('no loggea errores conocidos con status menor a 500', () => {
    const err = new NotFoundError();
    const res = createMockRes();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    errorHandler(err, {}, res, jest.fn());

    expect(consoleSpy).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});
