import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { swaggerSpec } from '../../src/docs/swagger.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Los métodos documentados de cada path tienen que ser los que la API realmente admite, tal como
// quedan montados las rutas. El Allow de un OPTIONS los informa sin ejecutar ningún controller.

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

describe('métodos documentados y Allow de la API', () => {
  test.each(Object.entries(swaggerSpec.paths))('%s', async (ruta, operaciones) => {
    const url = ruta.replace(/\{\w+\}/g, ID);

    const respuesta = await fetch(`${baseUrl}${url}`, { method: 'OPTIONS' });

    expect(respuesta.status).toBe(204);
    const reales = respuesta.headers
      .get('allow')
      .split(', ')
      .filter((metodo) => !['HEAD', 'OPTIONS'].includes(metodo));
    expect(reales.sort()).toEqual(
      Object.keys(operaciones)
        .map((m) => m.toUpperCase())
        .sort()
    );
  });
});
