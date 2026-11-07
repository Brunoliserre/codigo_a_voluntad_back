import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { swaggerSpec } from '../../src/docs/swagger.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// El candado de Swagger tiene que coincidir con lo que hace la API, en los dos sentidos: cada
// operación que declara security responde 401 sin sesión (y lo documenta), y ninguna operación
// sin security responde 401. Así no hace falta mirar qué middlewares tiene cada ruta: si alguien
// protege una ruta y no lo documenta, o documenta un candado que no existe, este test falla.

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

const operaciones = Object.entries(swaggerSpec.paths).flatMap(([ruta, metodos]) =>
  Object.entries(metodos).map(([metodo, operacion]) => [
    `${metodo.toUpperCase()} ${ruta}`,
    metodo.toUpperCase(),
    ruta.replace(/\{\w+\}/g, ID),
    operacion,
  ])
);

describe('security de Swagger y 401 de la API', () => {
  test('el spec define el esquema de la cookie de sesión', () => {
    expect(swaggerSpec.components.securitySchemes.cookieSesion).toMatchObject({
      type: 'apiKey',
      in: 'cookie',
      name: 'token',
    });
  });

  test.each(operaciones)('%s', async (_nombre, metodo, url, operacion) => {
    // Sin sesión y con un body vacío: lo que importa es si la ruta pide sesión antes de validar
    const respuesta = await fetch(`${baseUrl}${url}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: metodo === 'GET' ? undefined : '{}',
    });

    if (operacion.security) {
      expect(respuesta.status).toBe(401);
      expect(operacion.responses).toHaveProperty('401');
    } else {
      expect(respuesta.status).not.toBe(401);
    }
  });
});
