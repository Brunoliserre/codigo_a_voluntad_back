import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Un id inexistente en la URL es un 404 (el recurso pedido no está). Un id inexistente dentro del body
// es un 422: la URL existe, lo que no se puede procesar es el contenido.

const ID = '6ac69263-c572-4246-a614-386fa9000000';

let servidor;
let baseUrl;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

// Las rutas que crean proyectos o envían mensajes piden un colectivo con sesión
const COLECTIVO = { id: 'u1', rol: 'COLECTIVO', colectivoId: ID };

const enviar = (metodo, ruta, body) =>
  fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...comoUsuario(COLECTIVO) },
    body: JSON.stringify(body),
  });

describe('referencias inexistentes en el body', () => {
  test.each([
    [
      'POST /proyectos con referencias inexistentes',
      'POST',
      '/proyectos',
      {
        titulo: 'Sitio web',
        descripcion: 'Una web para la causa',
        perfiles: [
          {
            descripcion: 'Frontend',
            compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
            modalidades: ['GRATUITA'],
            habilidadesRequeridasIds: [ID],
          },
        ],
      },
    ],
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
