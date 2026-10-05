import { describe, expect, test } from '@jest/globals';
import { z } from 'zod';
import {
  enumDe,
  idRequerido,
  listaDeIds,
  textoOpcional,
  textoRequerido,
} from '../../src/schemas/comunes.schema.js';

const mensajeDe = (schema, valor) => {
  const resultado = schema.safeParse(valor);
  return resultado.success ? null : resultado.error.issues[0].message;
};

describe('textoRequerido', () => {
  test('acepta un texto y le quita los espacios de los extremos', () => {
    expect(textoRequerido().parse('  Comedor Alegre  ')).toBe('Comedor Alegre');
  });

  test.each([
    ['falta', undefined, 'Es obligatorio'],
    ['no es un texto', 123, 'Debe ser un texto'],
    ['es null', null, 'Debe ser un texto'],
    ['está vacío', '', 'No puede estar vacío'],
    ['tiene solo espacios', '   ', 'No puede estar vacío'],
  ])('rechaza si %s', (_caso, valor, mensaje) => {
    expect(mensajeDe(textoRequerido(), valor)).toBe(mensaje);
  });
});

describe('textoOpcional', () => {
  test('acepta que se omita', () => {
    expect(textoOpcional().parse(undefined)).toBeUndefined();
  });

  test('acepta un texto', () => {
    expect(textoOpcional().parse('CABA')).toBe('CABA');
  });

  test.each([
    ['está vacío', '', 'No puede estar vacío'],
    ['no es un texto', 5, 'Debe ser un texto'],
  ])('rechaza si se envía y %s', (_caso, valor, mensaje) => {
    expect(mensajeDe(textoOpcional(), valor)).toBe(mensaje);
  });
});

describe('enumDe', () => {
  const Tipo = Object.freeze({ A: 'A', B: 'B' });

  test('acepta un valor de las constantes', () => {
    expect(enumDe(Tipo).parse('B')).toBe('B');
  });

  test('rechaza un valor inexistente y lista los válidos', () => {
    expect(mensajeDe(enumDe(Tipo), 'C')).toBe('Debe ser uno de: A, B');
  });

  test('rechaza si falta', () => {
    expect(mensajeDe(enumDe(Tipo), undefined)).toBe('Es obligatorio');
  });
});

describe('idRequerido', () => {
  test('acepta un entero positivo', () => {
    expect(idRequerido().parse(7)).toBe(7);
  });

  test.each([
    ['falta', undefined, 'Es obligatorio'],
    ['no es un número', '7', 'Debe ser un número'],
    ['es decimal', 1.5, 'Debe ser un número entero'],
    ['es cero', 0, 'Debe ser mayor a 0'],
    ['es negativo', -4, 'Debe ser mayor a 0'],
  ])('rechaza si %s', (_caso, valor, mensaje) => {
    expect(mensajeDe(idRequerido(), valor)).toBe(mensaje);
  });
});

describe('listaDeIds', () => {
  test.each([
    ['una lista con ids', [1, 2, 3]],
    ['una lista vacía', []],
  ])('acepta %s', (_caso, ids) => {
    expect(listaDeIds().parse(ids)).toEqual(ids);
  });

  test.each([
    ['algo que no es una lista', 5, 'Debe ser una lista'],
    ['un id que no es número', [1, 'a'], 'Debe ser un número'],
    ['un id decimal', [1.5], 'Debe ser un número entero'],
    ['un id en cero', [0], 'Debe ser mayor a 0'],
    ['un id negativo', [-1], 'Debe ser mayor a 0'],
    ['ids repetidos', [1, 2, 1], 'No puede tener ids repetidos'],
  ])('rechaza %s', (_caso, ids, mensaje) => {
    expect(mensajeDe(listaDeIds(), ids)).toBe(mensaje);
  });

  test('informa la posición del id inválido', () => {
    const resultado = listaDeIds().safeParse([1, 'a']);

    expect(resultado.error.issues[0].path).toEqual([1]);
  });
});

describe('locale', () => {
  test('los mensajes sin texto propio salen en español', () => {
    expect(mensajeDe(z.number(), 'abc')).not.toMatch(/Invalid/);
  });
});
