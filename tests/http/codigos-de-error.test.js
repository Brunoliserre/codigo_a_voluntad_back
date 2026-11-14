import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Todas las respuestas de error llevan `codigo`, también las que no salen de un service: ruta
// inexistente, método no permitido, JSON roto y validación.

let servidor;
let baseUrl;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const pedir = async (ruta, opciones) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, opciones);
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

describe('código en las respuestas de error', () => {
  test('una ruta inexistente responde 404 con NO_ENCONTRADO', async () => {
    const { status, cuerpo } = await pedir('/no-existe');

    expect(status).toBe(404);
    expect(cuerpo.codigo).toBe('NO_ENCONTRADO');
  });

  test('un método no permitido responde 405 con METODO_NO_PERMITIDO', async () => {
    const { status, cuerpo } = await pedir('/colectivos', { method: 'DELETE' });

    expect(status).toBe(405);
    expect(cuerpo.codigo).toBe('METODO_NO_PERMITIDO');
  });

  test('un JSON mal formado responde 400 con JSON_INVALIDO', async () => {
    const { status, cuerpo } = await pedir('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ roto',
    });

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('JSON_INVALIDO');
  });

  test('un parámetro inválido responde 400 con DATOS_INVALIDOS y el detalle por campo', async () => {
    const { status, cuerpo } = await pedir('/proyectos?limite=diez');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(cuerpo.errores).toEqual([{ campo: 'limite', mensaje: expect.any(String) }]);
  });

  test('pedir la sesión sin estar logueado responde 401 con NO_AUTENTICADO', async () => {
    const { status, cuerpo } = await pedir('/auth/yo');

    expect(status).toBe(401);
    expect(cuerpo.codigo).toBe('NO_AUTENTICADO');
  });
});
