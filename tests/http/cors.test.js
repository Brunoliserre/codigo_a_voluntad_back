import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';

// app.js decide si activa CORS cuando se importa, así que la variable se define antes del import.
// Jest le da a cada archivo de test sus propios módulos: este valor no afecta a los demás tests.
process.env.CORS_ORIGIN = 'http://localhost:5173';
const { default: app } = await import('../../src/app.js');

let servidor;
let baseUrl;

beforeAll(async () => {
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  delete process.env.CORS_ORIGIN;
});

describe('CORS con CORS_ORIGIN definido', () => {
  test('un pedido desde el origen permitido recibe los headers de CORS', async () => {
    const respuesta = await fetch(`${baseUrl}/healthcheck`, {
      headers: { Origin: 'http://localhost:5173' },
    });

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(respuesta.headers.get('access-control-allow-credentials')).toBe('true');
  });

  test('el preflight tiene los headers de CORS y además el Allow de la ruta', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
      },
    });

    expect(respuesta.status).toBe(204);
    expect(respuesta.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(respuesta.headers.get('allow')).toBe('GET, HEAD, OPTIONS, POST');
  });

  test('un origen que no está en la lista no recibe permiso', async () => {
    const respuesta = await fetch(`${baseUrl}/healthcheck`, {
      headers: { Origin: 'http://sitio-ajeno.example' },
    });

    expect(respuesta.headers.get('access-control-allow-origin')).toBeNull();
  });
});
