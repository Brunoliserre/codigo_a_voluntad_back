import { describe, expect, test } from '@jest/globals';
import {
  LARGO_MAXIMO_MENSAJE,
  enviarMensajeSchema,
  listarMensajesQuerySchema,
  actualizarLeidoSchema,
  contarNoLeidosQuerySchema,
  mensajeParamsSchema,
  mensajesParamsSchema,
} from '../../src/schemas/mensaje-interno.schema.js';

const ID = '507f1f77-bcf8-46cd-a799-439011000000';
const OTRO_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';

const mensajeValido = (extra = {}) => ({ proyectoId: ID, contenido: 'Hola, ¿te sumás?', ...extra });

describe('enviarMensajeSchema', () => {
  test('acepta un mensaje sin perfilId', () => {
    expect(enviarMensajeSchema.parse(mensajeValido())).toEqual(mensajeValido());
  });

  test('acepta un mensaje con perfilId', () => {
    const datos = mensajeValido({ perfilId: OTRO_ID });

    expect(enviarMensajeSchema.parse(datos).perfilId).toBe(OTRO_ID);
  });

  test('recorta los espacios del contenido', () => {
    expect(enviarMensajeSchema.parse(mensajeValido({ contenido: '  Hola  ' })).contenido).toBe(
      'Hola'
    );
  });

  test('rechaza si falta proyectoId', () => {
    expect(() => enviarMensajeSchema.parse({ contenido: 'Hola' })).toThrow();
  });

  test('rechaza si falta contenido', () => {
    expect(() => enviarMensajeSchema.parse({ proyectoId: ID })).toThrow();
  });

  test.each(['', '   '])('rechaza un contenido vacío o de solo espacios (%j)', (contenido) => {
    expect(() => enviarMensajeSchema.parse(mensajeValido({ contenido }))).toThrow();
  });

  test('acepta un contenido de exactamente el largo máximo', () => {
    const contenido = 'a'.repeat(LARGO_MAXIMO_MENSAJE);

    expect(enviarMensajeSchema.parse(mensajeValido({ contenido })).contenido).toBe(contenido);
  });

  test('rechaza un contenido que supera el largo máximo', () => {
    const contenido = 'a'.repeat(LARGO_MAXIMO_MENSAJE + 1);

    expect(() => enviarMensajeSchema.parse(mensajeValido({ contenido }))).toThrow();
  });

  test('rechaza un proyectoId mal formado', () => {
    expect(() => enviarMensajeSchema.parse(mensajeValido({ proyectoId: '123' }))).toThrow();
  });

  test('rechaza un perfilId mal formado', () => {
    expect(() => enviarMensajeSchema.parse(mensajeValido({ perfilId: 'abc' }))).toThrow();
  });

  test('rechaza campos desconocidos, como colectivoId: el remitente sale del proyecto', () => {
    expect(() => enviarMensajeSchema.parse(mensajeValido({ colectivoId: ID }))).toThrow();
  });
});

describe('listarMensajesQuerySchema', () => {
  test('convierte "true" a booleano', () => {
    expect(listarMensajesQuerySchema.parse({ leido: 'true' }).leido).toBe(true);
  });

  test('convierte "false" a booleano', () => {
    expect(listarMensajesQuerySchema.parse({ leido: 'false' }).leido).toBe(false);
  });

  test('sin parámetros no filtra y pide la primera página, la más reciente primero', () => {
    expect(listarMensajesQuerySchema.parse({})).toEqual({
      pagina: 1,
      limite: 10,
      orden: 'recientes',
    });
  });

  test('acepta página, límite y orden', () => {
    expect(
      listarMensajesQuerySchema.parse({ pagina: '3', limite: '20', orden: 'antiguos' })
    ).toEqual({ pagina: 3, limite: 20, orden: 'antiguos' });
  });

  test('rechaza un orden inventado', () => {
    expect(() => listarMensajesQuerySchema.parse({ orden: 'alfabetico' })).toThrow();
  });

  test('rechaza valores que no son true ni false', () => {
    expect(() => listarMensajesQuerySchema.parse({ leido: 'si' })).toThrow();
  });

  test('rechaza parámetros desconocidos', () => {
    expect(() => listarMensajesQuerySchema.parse({ otro: 'x' })).toThrow();
  });
});

describe('contarNoLeidosQuerySchema', () => {
  test('acepta una query vacía', () => {
    expect(contarNoLeidosQuerySchema.parse({})).toEqual({});
  });

  test.each([{ leido: 'true' }, { pagina: '1' }, { otro: 'x' }])('rechaza %j', (query) => {
    expect(() => contarNoLeidosQuerySchema.parse(query)).toThrow();
  });
});

describe('actualizarLeidoSchema', () => {
  test.each([true, false])('acepta { leido: %s }', (leido) => {
    expect(actualizarLeidoSchema.parse({ leido })).toEqual({ leido });
  });

  test.each([
    {},
    { leido: 'true' },
    { leido: 'false' },
    { leido: 0 },
    { leido: null },
    { leido: true, otro: 1 },
    { leido: false, otro: 1 },
  ])('rechaza %j', (body) => {
    expect(() => actualizarLeidoSchema.parse(body)).toThrow();
  });
});

describe('params', () => {
  test('mensajesParamsSchema acepta un id válido y rechaza uno inválido', () => {
    expect(mensajesParamsSchema.parse({ id: ID })).toEqual({ id: ID });
    expect(() => mensajesParamsSchema.parse({ id: '1' })).toThrow();
  });

  test('mensajeParamsSchema exige ambos ids válidos', () => {
    expect(mensajeParamsSchema.parse({ id: ID, mensajeId: OTRO_ID })).toEqual({
      id: ID,
      mensajeId: OTRO_ID,
    });
    expect(() => mensajeParamsSchema.parse({ id: ID, mensajeId: 'x' })).toThrow();
    expect(() => mensajeParamsSchema.parse({ id: ID })).toThrow();
  });
});
