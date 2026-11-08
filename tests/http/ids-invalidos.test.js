import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Un id mal formado tiene que dar 400 en todos los endpoints, no un 500 por el CastError de Mongoose.
// Se prueba por HTTP porque el código de estado lo decide el error handler, no el controller.

const ID_VALIDO = '6ac69263-c572-4246-a614-386fa9000000';

// Las rutas que modifican un proyecto piden sesión: el id mal formado se rechaza antes de buscar
// el proyecto, así que alcanza con cualquier colectivo
const COLECTIVO = { id: 'u1', rol: 'COLECTIVO', colectivoId: ID_VALIDO };

const perfilValido = {
  descripcion: 'Tester',
  compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [ID_VALIDO],
};
const logroValido = { descripcion: 'Primer hito', porcentajeConcrecion: 10 };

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

const pedir = (metodo, ruta, body) =>
  fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...comoUsuario(COLECTIVO) },
    body: body ? JSON.stringify(body) : undefined,
  });

describe('ids mal formados en perfiles y logros', () => {
  test.each([
    ['GET', '/proyectos/pepito/perfiles', undefined],
    ['GET', '/proyectos/pepito/perfiles/' + ID_VALIDO, undefined],
    ['GET', `/proyectos/${ID_VALIDO}/perfiles/pepito`, undefined],
    ['POST', '/proyectos/pepito/perfiles', perfilValido],
    ['DELETE', '/proyectos/pepito/perfiles/' + ID_VALIDO, undefined],
    ['DELETE', `/proyectos/${ID_VALIDO}/perfiles/pepito`, undefined],
    ['GET', '/proyectos/pepito/logros', undefined],
    ['POST', '/proyectos/pepito/logros', logroValido],
    ['DELETE', '/proyectos/pepito/logros/' + ID_VALIDO, undefined],
    ['DELETE', `/proyectos/${ID_VALIDO}/logros/pepito`, undefined],
  ])('%s %s responde 400', async (metodo, ruta, body) => {
    const respuesta = await pedir(metodo, ruta, body);

    expect(respuesta.status).toBe(400);
    expect((await respuesta.json()).message).toContain('Debe ser un id válido');
  });

  test('un id válido pero inexistente sigue dando 404', async () => {
    const respuesta = await pedir('GET', `/proyectos/${ID_VALIDO}/perfiles`);

    expect(respuesta.status).toBe(404);
  });
});
