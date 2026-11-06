import { describe, expect, test } from '@jest/globals';
import { Usuario } from '../../src/domain/usuario/usuario.js';
import { Rol } from '../../src/domain/usuario/rol.js';

const COLECTIVO_ID = '507f1f77bcf86cd799439011';
const COLABORADORA_ID = '65f0a1b2c3d4e5f607182930';
const OTRO_ID = '6ac8368eb9e0b812efccffff';

const usuario = (extra = {}) =>
  new Usuario({ email: 'ana@mail.com', passwordHash: 'hash', rol: Rol.COLECTIVO, ...extra });

describe('Usuario', () => {
  test('genera su propio id (UUID) y la fecha de alta', () => {
    const nuevo = usuario();

    expect(nuevo.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(nuevo.fechaAlta).toBeInstanceOf(Date);
    expect(usuario().id).not.toBe(nuevo.id);
  });

  describe('esDelColectivo', () => {
    test('es verdadero para una cuenta de ese colectivo', () => {
      expect(usuario({ colectivoId: COLECTIVO_ID }).esDelColectivo(COLECTIVO_ID)).toBe(true);
    });

    test('es falso para una cuenta de otro colectivo', () => {
      expect(usuario({ colectivoId: OTRO_ID }).esDelColectivo(COLECTIVO_ID)).toBe(false);
    });

    test('es falso si el rol no es COLECTIVO, aunque el id coincida', () => {
      const raro = usuario({ rol: Rol.COLABORADORA, colectivoId: COLECTIVO_ID });

      expect(raro.esDelColectivo(COLECTIVO_ID)).toBe(false);
    });
  });

  describe('esLaColaboradora', () => {
    test('es verdadero solo para la cuenta de esa colaboradora', () => {
      const cuenta = usuario({ rol: Rol.COLABORADORA, colaboradoraId: COLABORADORA_ID });

      expect(cuenta.esLaColaboradora(COLABORADORA_ID)).toBe(true);
      expect(cuenta.esLaColaboradora(OTRO_ID)).toBe(false);
    });
  });

  test('esAdmin solo para el rol ADMIN', () => {
    expect(usuario({ rol: Rol.ADMIN }).esAdmin()).toBe(true);
    expect(usuario().esAdmin()).toBe(false);
  });
});
