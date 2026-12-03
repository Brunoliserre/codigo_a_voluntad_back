import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Un método que la ruta no declara responde 405 con el header Allow, no un 404: la URL existe.
// El 405 sale antes de los controllers, así que los ids de estos pedidos no necesitan existir.

const ID = '6ac69263-c572-4246-a614-386fa9000000';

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

const pedir = (metodo, ruta) => fetch(`${baseUrl}${ruta}`, { method: metodo });

describe('método no permitido', () => {
  test.each([
    ['DELETE', '/colectivos', 'GET, HEAD, OPTIONS, POST'],
    ['PUT', `/colectivos/${ID}`, 'GET, HEAD, OPTIONS, PATCH'],
    ['POST', `/colectivos/${ID}/proyectos`, 'GET, HEAD, OPTIONS'],
    ['POST', `/proyectos/${ID}`, 'GET, HEAD, OPTIONS, PATCH'],
    ['PATCH', `/proyectos/${ID}/perfiles`, 'GET, HEAD, OPTIONS, POST'],
    ['PUT', `/proyectos/${ID}/perfiles/${ID}`, 'DELETE, GET, HEAD, OPTIONS, PATCH'],
    ['PUT', `/proyectos/${ID}/logros/${ID}`, 'DELETE, GET, HEAD, OPTIONS, PATCH'],
    ['PUT', `/colaboradoras/${ID}`, 'GET, HEAD, OPTIONS, PATCH'],
    ['DELETE', '/habilidades', 'GET, HEAD, OPTIONS, POST'],
    ['POST', '/colaboraciones', 'GET, HEAD, OPTIONS'],
    ['PATCH', `/colaboraciones/${ID}`, 'GET, HEAD, OPTIONS'],
    ['PUT', `/colaboradoras/${ID}/mensajes`, 'GET, HEAD, OPTIONS, POST'],
    ['DELETE', `/colaboradoras/${ID}/mensajes/${ID}`, 'OPTIONS, PATCH'],
    ['POST', `/colaboradoras/${ID}/mensajes/no-leidos`, 'GET, HEAD, OPTIONS'],
    ['PATCH', `/colaboradoras/${ID}/mensajes/no-leidos`, 'GET, HEAD, OPTIONS'],
    ['POST', '/healthcheck', 'GET, HEAD, OPTIONS'],
    ['POST', '/cifras', 'GET, HEAD, OPTIONS'],
  ])('%s %s responde 405 con Allow: %s', async (metodo, ruta, permitidos) => {
    const respuesta = await pedir(metodo, ruta);

    expect(respuesta.status).toBe(405);
    expect(respuesta.headers.get('allow')).toBe(permitidos);
    const cuerpo = await respuesta.json();
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.message).toContain(`El método ${metodo} no está permitido`);
  });

  test('OPTIONS responde 204 con los métodos de la ruta', async () => {
    const respuesta = await pedir('OPTIONS', '/colectivos');

    expect(respuesta.status).toBe(204);
    expect(respuesta.headers.get('allow')).toBe('GET, HEAD, OPTIONS, POST');
  });

  test('HEAD sobre una ruta con GET responde 200', async () => {
    const respuesta = await pedir('HEAD', '/healthcheck');

    expect(respuesta.status).toBe(200);
  });

  test('una ruta que no existe sigue dando 404', async () => {
    const respuesta = await pedir('DELETE', '/ruta-que-no-existe');

    expect(respuesta.status).toBe(404);
  });
});
