import { describe, expect, jest, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { cargarUsuario } from '../../src/middlewares/auth.js';
import { firmar } from '../../src/services/token.service.js';
import { Usuario } from '../../src/domain/usuario/usuario.js';
import { Rol } from '../../src/domain/usuario/rol.js';

const usuario = new Usuario({ rol: Rol.COLABORADORA, colaboradoraId: 'c1' });

// Corre el middleware: siempre tiene que seguir (next sin error), nunca responde 401 por su cuenta
const correr = (req) => {
  const next = jest.fn();
  cargarUsuario(req, {}, next);
  expect(next).toHaveBeenCalledWith();
  return req;
};

describe('cargarUsuario (autenticación global)', () => {
  test('con un token válido deja en req.usuario el objeto del contrato de autorizacion.js', () => {
    const req = correr({ cookies: { token: firmar(usuario) } });

    expect(req.usuario).toEqual({
      id: usuario.id,
      rol: Rol.COLABORADORA,
      colectivoId: null,
      colaboradoraId: 'c1',
    });
  });

  test('sin token no toca req.usuario y sigue', () => {
    expect(correr({ cookies: {} })).not.toHaveProperty('usuario');
  });

  test('con un token inválido no toca req.usuario y sigue', () => {
    expect(correr({ cookies: { token: 'cualquier.cosa.rara' } })).not.toHaveProperty('usuario');
  });

  test('con un token vencido no toca req.usuario y sigue', () => {
    const vencido = jwt.sign(
      { sub: usuario.id, rol: Rol.COLABORADORA, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_SECRET
    );

    expect(correr({ cookies: { token: vencido } })).not.toHaveProperty('usuario');
  });
});
