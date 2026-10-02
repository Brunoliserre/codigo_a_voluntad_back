import { jest, beforeEach, describe, expect, test } from '@jest/globals';
import { z } from 'zod';
import { errorHandler } from '../../src/middlewares/error-handler.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

const resFalso = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('errorHandler', () => {
  test('un ZodError responde 400 con el detalle de los errores', () => {
    const res = resFalso();
    const { error } = z.strictObject({ titulo: z.string() }).safeParse({});

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    const cuerpo = res.json.mock.calls[0][0];
    expect(cuerpo.status).toBe('fail');
    expect(Array.isArray(cuerpo.errores)).toBe(true);
    expect(cuerpo.errores.length).toBeGreaterThan(0);
  });

  test('un AppError responde con su propio status code', () => {
    const res = resFalso();

    errorHandler(new NotFoundError('No existe el proyecto con el id 99'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    const cuerpo = res.json.mock.calls[0][0];
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.message).toBe('No existe el proyecto con el id 99');
    expect(cuerpo.timestamp).toBeDefined();
  });

  test('un error HTTP de librería usa su status', () => {
    const res = resFalso();
    const error = Object.assign(new SyntaxError('JSON malformado'), { status: 400 });

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('un error inesperado responde 500 sin revelar detalles', () => {
    const res = resFalso();

    errorHandler(new TypeError('Cannot read properties of undefined'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    const cuerpo = res.json.mock.calls[0][0];
    expect(cuerpo.status).toBe('error');
    expect(cuerpo.message).not.toMatch(/Cannot read properties/);
    expect(cuerpo.stack).toBeUndefined();
  });

  test('loguea los errores inesperados', () => {
    errorHandler(new Error('algo raro'), {}, resFalso(), jest.fn());

    expect(console.error).toHaveBeenCalled();
  });
});
