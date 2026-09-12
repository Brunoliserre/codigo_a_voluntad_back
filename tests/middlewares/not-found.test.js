import { describe, expect, jest, test } from '@jest/globals';
import { notFoundHandler } from '../../src/middlewares/not-found.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';

describe('notFoundHandler', () => {
  test('delega un NotFoundError con la url pedida al middleware de errores', () => {
    const req = { originalUrl: '/no-existe' };
    const next = jest.fn();

    notFoundHandler(req, {}, next);

    expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    const err = next.mock.calls[0][0];
    expect(err.code).toBe('ROUTE_NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(err.message).toContain('/no-existe');
  });
});
