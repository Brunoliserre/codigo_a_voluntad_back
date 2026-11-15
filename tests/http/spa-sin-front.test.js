import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';

// Sin bundle compilado el backend corre solo como API. Se apunta FRONT_DIST a una carpeta que no
// existe para que el resultado no dependa de si alguien compiló el front en ./public
process.env.FRONT_DIST = join(tmpdir(), 'no-existe-este-front');
const { default: app } = await import('../../src/app.js');

let servidor;
let baseUrl;

beforeAll(async () => {
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  delete process.env.FRONT_DIST;
});

describe('sin bundle del front', () => {
  test('una ruta fuera de /api responde 404 en JSON', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos/123`);

    expect(respuesta.status).toBe(404);
    expect(respuesta.headers.get('content-type')).toMatch(/application\/json/);
  });

  test('la API responde igual', async () => {
    const respuesta = await fetch(`${baseUrl}/api/healthcheck`);

    expect(respuesta.status).toBe(200);
  });
});
