import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// PATCH /habilidades/{id}: el ADMIN cambia el título y el código queda el de alta. El 401 y el
// 403 están con el resto en tests/http/autorizacion.test.js

const ADMIN = { id: 'admin', rol: 'ADMIN' };
const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let servidor;
let baseUrl;
let react;

const renombrar = async (id, body) => {
  const respuesta = await fetch(`${baseUrl}/habilidades/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...comoUsuario(ADMIN) },
    body: JSON.stringify(body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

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

beforeEach(async () => {
  await limpiarColecciones();
  react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
});

describe('PATCH /habilidades/{id}', () => {
  test('el ADMIN cambia el título y el código no cambia', async () => {
    const { status, cuerpo } = await renombrar(react.id, { titulo: 'React para la web' });

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({
      id: react.id,
      titulo: 'React para la web',
      codigo: 'desarrollo_web_react',
      descripcion: 'React',
    });
    expect(await habilidadService.obtenerHabilidad(react.id)).toMatchObject({
      titulo: 'React para la web',
      codigo: 'desarrollo_web_react',
    });
  });

  test('puede volver a poner su propio título', async () => {
    const { status } = await renombrar(react.id, { titulo: 'desarrollo web REACT' });

    expect(status).toBe(200);
  });

  test('con el título de otra habilidad responde 409, igual que el alta', async () => {
    await habilidadService.crearHabilidad({ titulo: 'Backend Node', descripcion: 'Node' });

    const { status } = await renombrar(react.id, { titulo: 'backend   node' });

    expect(status).toBe(409);
  });

  test('con el código de otra que ya fue renombrada responde 409', async () => {
    const node = await habilidadService.crearHabilidad({
      titulo: 'Backend Node',
      descripcion: 'Node',
    });
    await habilidadService.renombrarHabilidad(node.id, 'Node.js');

    // backend_node sigue siendo el código de la otra, aunque su título ya sea otro
    expect((await renombrar(react.id, { titulo: 'Backend Node' })).status).toBe(409);
    // y su título nuevo también está tomado
    expect((await renombrar(react.id, { titulo: 'node.js' })).status).toBe(409);
  });

  test('una habilidad inexistente responde 404', async () => {
    const { status } = await renombrar(ID_INEXISTENTE, { titulo: 'Otra' });

    expect(status).toBe(404);
  });

  test.each([
    ['el cuerpo vacío', {}],
    ['un título vacío', { titulo: '   ' }],
    ['un título que no es texto', { titulo: 3 }],
    ['un campo extra', { titulo: 'Otra', codigo: 'otra' }],
    ['un título de más de 100 caracteres', { titulo: 'a'.repeat(101) }],
  ])('con %s responde 400', async (_descripcion, body) => {
    const { status } = await renombrar(react.id, body);

    expect(status).toBe(400);
  });
});

describe('POST /habilidades con el mismo límite de título', () => {
  test('un título de más de 100 caracteres responde 400', async () => {
    const respuesta = await fetch(`${baseUrl}/habilidades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...comoUsuario(ADMIN) },
      body: JSON.stringify({ titulo: 'a'.repeat(101), descripcion: 'x' }),
    });

    expect(respuesta.status).toBe(400);
  });
});
