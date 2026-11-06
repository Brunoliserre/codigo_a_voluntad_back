import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';

// Sin CORS_ORIGIN (como en producción) la API no habilita CORS para ningún origen
delete process.env.CORS_ORIGIN;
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
});

describe('CORS sin CORS_ORIGIN', () => {
  test('no se envía ningún header de CORS', async () => {
    const respuesta = await fetch(`${baseUrl}/healthcheck`, {
      headers: { Origin: 'http://localhost:5173' },
    });

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('access-control-allow-origin')).toBeNull();
  });
});
