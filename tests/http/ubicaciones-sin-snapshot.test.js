import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';

// Jest arranca cada archivo con los módulos limpios: acá el snapshot de Geo nunca se cargó,
// como en un servidor que todavía no pudo hablar con Geo
let servidor;
let baseUrl;

beforeAll(async () => {
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/ubicaciones`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
});

describe('ubicaciones sin snapshot de Geo', () => {
  test('las provincias responden 503', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias`);

    expect(respuesta.status).toBe(503);
  });

  test('las localidades responden 503', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias/14/localidades`);

    expect(respuesta.status).toBe(503);
  });
});
