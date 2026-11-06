import { describe, expect, jest, test } from '@jest/globals';
import { autenticar, autorizar } from '../../src/middlewares/auth.js';
import { firmar } from '../../src/services/token.service.js';
import { Usuario } from '../../src/domain/usuario/usuario.js';
import { Rol } from '../../src/domain/usuario/rol.js';
import { NoAutenticadoError } from '../../src/errors/NoAutenticadoError.js';
import { AccesoDenegadoError } from '../../src/errors/AccesoDenegadoError.js';

const usuario = new Usuario({ rol: Rol.COLABORADORA, colaboradoraId: 'c1' });

// Corre el middleware y devuelve con qué se llamó a next (undefined = siguió de largo)
const correr = (middleware, req) => {
  const next = jest.fn();
  middleware(req, {}, next);
  expect(next).toHaveBeenCalledTimes(1);
  return next.mock.calls[0][0];
};

describe('autenticar (¿quién sos?)', () => {
  test('con un token válido en la cookie deja el usuario en req.usuario', () => {
    const req = { cookies: { token: firmar(usuario) } };

    expect(correr(autenticar, req)).toBeUndefined();
    expect(req.usuario.id).toBe(usuario.id);
    expect(req.usuario.rol).toBe(Rol.COLABORADORA);
  });

  test('sin token responde 401 "No autenticado"', () => {
    const error = correr(autenticar, { cookies: {} });

    expect(error).toBeInstanceOf(NoAutenticadoError);
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe('No autenticado');
  });

  test('con un token inválido responde 401 "Token inválido o vencido"', () => {
    const error = correr(autenticar, { cookies: { token: 'cualquier.cosa.rara' } });

    expect(error).toBeInstanceOf(NoAutenticadoError);
    expect(error.message).toBe('Token inválido o vencido');
  });
});

describe('autorizar (¿qué podés hacer?)', () => {
  test('deja pasar si el rol está entre los permitidos', () => {
    const req = { usuario };

    expect(correr(autorizar(Rol.COLECTIVO, Rol.COLABORADORA), req)).toBeUndefined();
  });

  test('responde 403 si el rol no alcanza', () => {
    const error = correr(autorizar(Rol.ADMIN), { usuario });

    expect(error).toBeInstanceOf(AccesoDenegadoError);
    expect(error.statusCode).toBe(403);
    expect(error.message).toBe('No tenés permisos');
  });
});
