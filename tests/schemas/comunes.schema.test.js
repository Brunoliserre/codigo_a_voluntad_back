import { describe, expect, test } from '@jest/globals';
import { z } from 'zod';
import {
  enumDe,
  fechaOpcional,
  idRequerido,
  listaDeIds,
  textoOpcional,
  textoRequerido,
} from '../../src/schemas/comunes.schema.js';

const mensajeDe = (schema, valor) => {
  const resultado = schema.safeParse(valor);
  return resultado.success ? null : resultado.error.issues[0].message;
};

const ID_A = '507f1f77-bcf8-46cd-a799-439011000000';
const ID_B = '507f191e-810c-4197-a29d-e860ea000000';
const ID_C = '65f0a1b2-c3d4-4e5f-a607-182930000000';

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

describe('locale', () => {
  test('los mensajes sin texto propio salen en español', () => {
    expect(mensajeDe(z.number(), 'abc')).not.toMatch(/Invalid/);
  });
});

describe('idRequerido', () => {
  test('acepta un id de dominio (UUID)', () => {
    expect(idRequerido().parse(ID_A)).toBe(ID_A);
  });

  test.each([
    ['no está', undefined, 'Es obligatorio'],
    ['es un número', 7, 'Debe ser un texto'],
    ['es más corto que un UUID', 'abc123', 'Debe ser un id válido'],
    ['es un _id de Mongo (ObjectId)', '507f1f77bcf86cd799439011', 'Debe ser un id válido'],
    [
      'tiene caracteres que no son hexadecimales',
      'zzzzzzzzzzzzzzzzzzzzzzzz',
      'Debe ser un id válido',
    ],
    ['está vacío', '', 'Debe ser un id válido'],
  ])('rechaza si %s', (_caso, valor, mensaje) => {
    expect(mensajeDe(idRequerido(), valor)).toBe(mensaje);
  });
});

describe('listaDeIds', () => {
  test.each([
    ['una lista con ids', [ID_A, ID_B, ID_C]],
    ['una lista vacía', []],
  ])('acepta %s', (_caso, ids) => {
    expect(listaDeIds().parse(ids)).toEqual(ids);
  });

  test.each([
    ['un id que no es texto', [1], 'Debe ser un texto'],
    ['un id con formato inválido', ['abc'], 'Debe ser un id válido'],
    ['ids repetidos', [ID_A, ID_B, ID_A], 'No puede tener ids repetidos'],
  ])('rechaza %s', (_caso, ids, mensaje) => {
    expect(mensajeDe(listaDeIds(), ids)).toBe(mensaje);
  });

  test('informa la posición del id inválido', () => {
    const resultado = listaDeIds().safeParse([ID_A, 'a']);

    expect(resultado.error.issues[0].path).toEqual([1]);
  });
});

describe('fechaOpcional', () => {
  test('convierte un texto ISO 8601 en Date', () => {
    expect(fechaOpcional().parse('2026-10-01T12:00:00Z')).toEqual(
      new Date('2026-10-01T12:00:00.000Z')
    );
  });

  test('acepta milisegundos y zona horaria', () => {
    expect(fechaOpcional().parse('2026-10-01T09:00:00.500-03:00')).toEqual(
      new Date('2026-10-01T12:00:00.500Z')
    );
  });

  test('si se omite es válida', () => {
    expect(fechaOpcional().parse(undefined)).toBeUndefined();
  });

  test.each([['no-es-fecha'], ['2026-10-01'], [null], [true], [0]])(
    'rechaza %p con un mensaje propio',
    (valor) => {
      expect(mensajeDe(fechaOpcional(), valor)).toBe(
        'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z'
      );
    }
  );
});
