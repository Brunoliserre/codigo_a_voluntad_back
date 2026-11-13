import { describe, expect, test } from '@jest/globals';
import { contieneTexto, patronDe } from '../../src/repositories/texto.js';

// El patrón se prueba como regex de JavaScript, con la misma bandera i que usa Mongo
const coincide = (texto, valor) => new RegExp(patronDe(texto), 'i').test(valor);

describe('patronDe', () => {
  test.each([
    ['cordoba', 'Córdoba'],
    ['Córdoba', 'cordoba'],
    ['CORDOBA', 'córdoba'],
    ['nino', 'Niño'],
    ['niño', 'nino'],
    ['web', 'Sitio WEB institucional'],
    ['ción', 'Organizacion barrial'],
  ])('"%s" encuentra "%s"', (texto, valor) => {
    expect(coincide(texto, valor)).toBe(true);
  });

  test.each([
    ['cordoba', 'Mendoza'],
    ['web', 'w e b'],
  ])('"%s" no encuentra "%s"', (texto, valor) => {
    expect(coincide(texto, valor)).toBe(false);
  });

  test('escapa los caracteres especiales: c++ busca literalmente c++', () => {
    expect(patronDe('c++')).toBe('c\\+\\+');
    expect(coincide('c++', 'Programación en C++')).toBe(true);
    expect(coincide('c++', 'ccc')).toBe(false);
  });

  test('una regex que manda el usuario se busca como texto', () => {
    expect(coincide('.*', 'cualquier cosa')).toBe(false);
    expect(coincide('.*', 'termina en .*')).toBe(true);
    expect(coincide('(a|b)', 'a')).toBe(false);
  });
});

describe('contieneTexto', () => {
  test('arma un $or con la misma regex en cada campo', () => {
    expect(contieneTexto(['titulo', 'descripcion'], 'web')).toEqual({
      $or: [
        { titulo: { $regex: 'w[eéèëê]b', $options: 'i' } },
        { descripcion: { $regex: 'w[eéèëê]b', $options: 'i' } },
      ],
    });
  });
});
