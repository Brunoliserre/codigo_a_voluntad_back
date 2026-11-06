import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Un id inexistente en la URL es un 404 (el recurso pedido no está). Un id inexistente dentro del body
// es un 422: la URL existe, lo que no se puede procesar es el contenido.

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

const enviar = (metodo, ruta, body) =>
  fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const proyectoNuevo = {
  titulo: 'Sitio web',
  descripcion: 'Una web',
  colectivoId: ID,
  perfiles: [
    {
      descripcion: 'Dev',
      compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 5 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [ID],
    },
  ],
};

describe('referencias inexistentes en el body', () => {
  test.each([
    [
      'POST /colaboraciones',
      'POST',
      '/colaboraciones',
      { proyectoId: ID, perfilId: ID, colaboradoraId: ID },
    ],
    ['POST /proyectos', 'POST', '/proyectos', proyectoNuevo],
  ])('%s responde 422', async (_nombre, metodo, ruta, body) => {
    const respuesta = await enviar(metodo, ruta, body);

    expect(respuesta.status).toBe(422);
    expect((await respuesta.json()).message).toContain('No existe');
  });

  test('un id inexistente en la URL sigue siendo 404', async () => {
    const respuesta = await enviar('POST', `/colaboradoras/${ID}/mensajes`, {
      proyectoId: ID,
      contenido: 'Hola',
    });

    expect(respuesta.status).toBe(404);
  });
});
