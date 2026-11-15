import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';

// Un bundle de mentira, como el que deja vite build. app.js busca la carpeta cuando se importa,
// así que se arma y se define FRONT_DIST antes del import
const carpetaFront = mkdtempSync(join(tmpdir(), 'front-'));
mkdirSync(join(carpetaFront, 'assets'));
writeFileSync(join(carpetaFront, 'index.html'), '<!doctype html><div id="root"></div>');
writeFileSync(join(carpetaFront, 'assets', 'app.js'), 'console.log("front");');

process.env.FRONT_DIST = carpetaFront;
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
  rmSync(carpetaFront, { recursive: true, force: true });
});

describe('front servido por Express', () => {
  test.each(['/', '/proyectos/123', '/login'])(
    'GET %s devuelve el index.html del SPA',
    async (ruta) => {
      const respuesta = await fetch(`${baseUrl}${ruta}`);

      expect(respuesta.status).toBe(200);
      expect(respuesta.headers.get('content-type')).toMatch(/text\/html/);
      expect(await respuesta.text()).toContain('<div id="root"></div>');
    }
  );

  test('un archivo del bundle se sirve tal cual', async () => {
    const respuesta = await fetch(`${baseUrl}/assets/app.js`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toMatch(/javascript/);
    expect(await respuesta.text()).toBe('console.log("front");');
  });

  test('una ruta de API que no existe responde 404 en JSON, no el HTML', async () => {
    const respuesta = await fetch(`${baseUrl}/api/no-existe`);

    expect(respuesta.status).toBe(404);
    expect(respuesta.headers.get('content-type')).toMatch(/application\/json/);
    expect((await respuesta.json()).message).toBe('No existe el recurso /api/no-existe');
  });

  test('la API sigue respondiendo bajo /api', async () => {
    const respuesta = await fetch(`${baseUrl}/api/healthcheck`);

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).status).toBe('ok');
  });

  test('un método distinto de GET fuera de /api responde 404 en JSON', async () => {
    const respuesta = await fetch(`${baseUrl}/cualquier-cosa`, { method: 'POST' });

    expect(respuesta.status).toBe(404);
    expect(respuesta.headers.get('content-type')).toMatch(/application\/json/);
  });
});
