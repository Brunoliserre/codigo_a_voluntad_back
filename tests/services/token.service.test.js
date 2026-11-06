import { describe, expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { firmar, verificar } from '../../src/services/token.service.js';
import { Usuario } from '../../src/domain/usuario/usuario.js';
import { Rol } from '../../src/domain/usuario/rol.js';

const COLECTIVO_ID = '507f1f77bcf86cd799439011';

const usuario = new Usuario({
  email: 'laura@comedor.org',
  passwordHash: 'hash-secreto',
  rol: Rol.COLECTIVO,
  colectivoId: COLECTIVO_ID,
});

// Base64Url de un objeto, para armar tokens a mano
const b64 = (objeto) => Buffer.from(JSON.stringify(objeto)).toString('base64url');

describe('token.service', () => {
  test('firma un JWT con el id (sub), el rol y el perfil, y lo verifica', () => {
    const verificado = verificar(firmar(usuario));

    expect(verificado).toBeInstanceOf(Usuario);
    expect(verificado.id).toBe(usuario.id);
    expect(verificado.rol).toBe(Rol.COLECTIVO);
    expect(verificado.esDelColectivo(COLECTIVO_ID)).toBe(true);
  });

  test('el payload es legible pero no lleva datos sensibles', () => {
    const payload = jwt.decode(firmar(usuario));

    expect(Object.keys(payload).sort()).toEqual(
      ['colaboradoraId', 'colectivoId', 'exp', 'iat', 'rol', 'sub'].sort()
    );
    expect(JSON.stringify(payload)).not.toMatch(/hash-secreto|laura@comedor/);
  });

  test('vence en 1 hora por defecto', () => {
    const { iat, exp } = jwt.decode(firmar(usuario));

    expect(exp - iat).toBe(60 * 60);
  });

  test('token tampering: si alguien edita el payload (rol: ADMIN), la firma no coincide', () => {
    const [header, , firma] = firmar(usuario).split('.');
    const editado = `${header}.${b64({ sub: usuario.id, rol: Rol.ADMIN })}.${firma}`;

    expect(() => verificar(editado)).toThrow();
  });

  test('alg confusion: rechaza un token con alg "none" y sin firma', () => {
    const sinFirma = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: usuario.id, rol: Rol.ADMIN })}.`;

    expect(() => verificar(sinFirma)).toThrow();
  });

  test('rechaza un token firmado con otro secreto', () => {
    const ajeno = jwt.sign({ sub: usuario.id, rol: Rol.ADMIN }, 'otro-secreto', {
      expiresIn: 3600,
    });

    expect(() => verificar(ajeno)).toThrow();
  });

  test('rechaza un token vencido', () => {
    const vencido = jwt.sign(
      { sub: usuario.id, rol: Rol.COLECTIVO, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_SECRET
    );

    expect(() => verificar(vencido)).toThrow();
  });
});
