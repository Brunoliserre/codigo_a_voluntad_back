import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as mensajeService from '../../src/services/mensaje-interno.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// Cada ruta protegida, recorrida por HTTP con tres usuarios: sin sesión (401), uno que no puede
// (403) y el que sí puede (2xx). La sesión se simula con tests/helpers/sesion.js

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let servidor;
let baseUrl;
let habilidad;
let colectivo;
let otroColectivo;
let proyecto;
let colaboradora;
let otraColaboradora;
let mensaje;

const ADMIN = { id: 'admin', rol: 'ADMIN' };
const delColectivo = (c) => ({ id: `u-${c.id}`, rol: 'COLECTIVO', colectivoId: c.id });
const deLaColaboradora = (c) => ({ id: `u-${c.id}`, rol: 'COLABORADORA', colaboradoraId: c.id });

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

  habilidad = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
  otroColectivo = await colectivoService.crearColectivo({
    nombre: 'Comedor Alegre',
    descripcion: 'Comedor infantil',
    tipoColectivo: 'ASOCIACION_BARRIAL',
  });
  proyecto = await proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    colectivoId: colectivo.id,
    perfiles: [perfil()],
  });
  await proyectoService.agregarLogro(proyecto.id, {
    descripcion: 'Primer hito',
    porcentajeConcrecion: 10,
  });
  proyecto = await proyectoService.obtenerProyecto(proyecto.id);
  colaboradora = await colaboradoraService.crearColaboradora({
    nickname: 'devReact',
    aceptaMensajesInternos: true,
    habilidadIds: [habilidad.id],
  });
  otraColaboradora = await colaboradoraService.crearColaboradora({ nickname: 'otraDev' });
  mensaje = await mensajeService.enviarMensaje(
    colaboradora.id,
    { proyectoId: proyecto.id, contenido: 'Hola' },
    delColectivo(colectivo)
  );
});

const perfil = () => ({
  descripcion: 'Frontend',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [habilidad.id],
});

const pedir = async ({ metodo, ruta, body }, usuario) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return respuesta.status;
};

// Cada caso es una función porque los ids recién existen después del beforeEach
const CASOS = [
  [
    'POST /proyectos',
    () => ({
      metodo: 'POST',
      ruta: '/proyectos',
      body: {
        titulo: 'Otro proyecto',
        descripcion: 'Otra web',
        perfiles: [perfil()],
      },
      sinPermiso: deLaColaboradora(colaboradora),
      conPermiso: delColectivo(colectivo),
      esperado: 201,
    }),
  ],
  [
    'PATCH /proyectos/:id',
    () => ({
      metodo: 'PATCH',
      ruta: `/proyectos/${proyecto.id}`,
      body: { estado: 'FINALIZADO' },
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 200,
    }),
  ],
  [
    'POST /proyectos/:id/perfiles',
    () => ({
      metodo: 'POST',
      ruta: `/proyectos/${proyecto.id}/perfiles`,
      body: perfil(),
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 201,
    }),
  ],
  [
    'PATCH /proyectos/:id/perfiles/:perfilId',
    () => ({
      metodo: 'PATCH',
      ruta: `/proyectos/${proyecto.id}/perfiles/${proyecto.perfiles[0].id}`,
      body: { descripcion: 'Tester' },
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 200,
    }),
  ],
  [
    'DELETE /proyectos/:id/perfiles/:perfilId',
    () => ({
      metodo: 'DELETE',
      ruta: `/proyectos/${proyecto.id}/perfiles/${proyecto.perfiles[0].id}`,
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 204,
    }),
  ],
  [
    'POST /proyectos/:id/logros',
    () => ({
      metodo: 'POST',
      ruta: `/proyectos/${proyecto.id}/logros`,
      body: { descripcion: 'Segundo hito', porcentajeConcrecion: 20 },
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 201,
    }),
  ],
  [
    'PATCH /proyectos/:id/logros/:logroId',
    () => ({
      metodo: 'PATCH',
      ruta: `/proyectos/${proyecto.id}/logros/${proyecto.logros[0].id}`,
      body: { descripcion: 'Hito corregido' },
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 200,
    }),
  ],
  [
    'DELETE /proyectos/:id/logros/:logroId',
    () => ({
      metodo: 'DELETE',
      ruta: `/proyectos/${proyecto.id}/logros/${proyecto.logros[0].id}`,
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 204,
    }),
  ],
  [
    'PATCH /colectivos/:id',
    () => ({
      metodo: 'PATCH',
      ruta: `/colectivos/${colectivo.id}`,
      body: { descripcion: 'Merendero' },
      sinPermiso: delColectivo(otroColectivo),
      conPermiso: delColectivo(colectivo),
      esperado: 200,
    }),
  ],
  [
    'PATCH /colaboradoras/:id',
    () => ({
      metodo: 'PATCH',
      ruta: `/colaboradoras/${colaboradora.id}`,
      body: { aceptaMensajesInternos: false },
      sinPermiso: deLaColaboradora(otraColaboradora),
      conPermiso: deLaColaboradora(colaboradora),
      esperado: 200,
    }),
  ],
  [
    'GET /colaboradoras/:id/mensajes',
    () => ({
      metodo: 'GET',
      ruta: `/colaboradoras/${colaboradora.id}/mensajes`,
      sinPermiso: delColectivo(colectivo),
      conPermiso: deLaColaboradora(colaboradora),
      esperado: 200,
    }),
  ],
  [
    'GET /colaboradoras/:id/mensajes/no-leidos',
    () => ({
      metodo: 'GET',
      ruta: `/colaboradoras/${colaboradora.id}/mensajes/no-leidos`,
      sinPermiso: deLaColaboradora(otraColaboradora),
      conPermiso: deLaColaboradora(colaboradora),
      esperado: 200,
    }),
  ],
  [
    'PATCH /colaboradoras/:id/mensajes/:mensajeId',
    () => ({
      metodo: 'PATCH',
      ruta: `/colaboradoras/${colaboradora.id}/mensajes/${mensaje.id}`,
      body: { leido: true },
      sinPermiso: deLaColaboradora(otraColaboradora),
      conPermiso: deLaColaboradora(colaboradora),
      esperado: 200,
    }),
  ],
  [
    'POST /colaboradoras/:id/mensajes',
    () => ({
      metodo: 'POST',
      ruta: `/colaboradoras/${colaboradora.id}/mensajes`,
      body: { proyectoId: proyecto.id, contenido: 'Hola de nuevo' },
      sinPermiso: deLaColaboradora(colaboradora),
      conPermiso: delColectivo(colectivo),
      esperado: 201,
    }),
  ],
  [
    'POST /colectivos',
    () => ({
      metodo: 'POST',
      ruta: '/colectivos',
      body: {
        nombre: 'Huerta Comunitaria',
        descripcion: 'Huerta del barrio',
        tipoColectivo: 'ONG',
      },
      sinPermiso: delColectivo(colectivo),
      conPermiso: ADMIN,
      esperado: 201,
    }),
  ],
  [
    'POST /colaboradoras',
    () => ({
      metodo: 'POST',
      ruta: '/colaboradoras',
      body: { nickname: 'nuevaDev' },
      sinPermiso: deLaColaboradora(colaboradora),
      conPermiso: ADMIN,
      esperado: 201,
    }),
  ],
  [
    'POST /habilidades',
    () => ({
      metodo: 'POST',
      ruta: '/habilidades',
      body: { titulo: 'Testing E2E con Cypress', descripcion: 'Cypress' },
      sinPermiso: delColectivo(colectivo),
      conPermiso: ADMIN,
      esperado: 201,
    }),
  ],
  [
    'PATCH /habilidades/{id}',
    () => ({
      metodo: 'PATCH',
      ruta: `/habilidades/${habilidad.id}`,
      body: { titulo: habilidad.titulo },
      sinPermiso: deLaColaboradora(colaboradora),
      conPermiso: ADMIN,
      esperado: 200,
    }),
  ],
];

describe.each(CASOS)('%s', (_nombre, caso) => {
  test('sin sesión responde 401', async () => {
    expect(await pedir(caso())).toBe(401);
  });

  test('con un usuario sin permiso responde 403', async () => {
    const datos = caso();
    expect(await pedir(datos, datos.sinPermiso)).toBe(403);
  });

  test('con el usuario que tiene permiso responde 2xx', async () => {
    const datos = caso();
    expect(await pedir(datos, datos.conPermiso)).toBe(datos.esperado);
  });
});

describe('POST /proyectos toma el colectivo de la sesión', () => {
  test('el proyecto creado es del colectivo logueado', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...comoUsuario(delColectivo(otroColectivo)) },
      body: JSON.stringify({
        titulo: 'Huerta',
        descripcion: 'App de la huerta',
        perfiles: [perfil()],
      }),
    });

    expect(respuesta.status).toBe(201);
    expect((await respuesta.json()).colectivoId).toBe(otroColectivo.id);
  });

  test('mandar colectivoId en el body responde 400', async () => {
    const status = await pedir(
      {
        metodo: 'POST',
        ruta: '/proyectos',
        body: {
          titulo: 'Huerta',
          descripcion: 'App',
          perfiles: [perfil()],
          colectivoId: colectivo.id,
        },
      },
      delColectivo(otroColectivo)
    );
    expect(status).toBe(400);
  });
});

describe('orden de los errores en las rutas de un proyecto', () => {
  test('un proyecto inexistente responde 404 aunque el usuario no sea el dueño', async () => {
    const status = await pedir(
      { metodo: 'PATCH', ruta: `/proyectos/${ID_INEXISTENTE}`, body: { estado: 'FINALIZADO' } },
      delColectivo(otroColectivo)
    );
    expect(status).toBe(404);
  });

  test('sin sesión responde 401 aunque el proyecto no exista', async () => {
    const status = await pedir({
      metodo: 'PATCH',
      ruta: `/proyectos/${ID_INEXISTENTE}`,
      body: { estado: 'FINALIZADO' },
    });
    expect(status).toBe(401);
  });
});

describe('las lecturas siguen siendo públicas', () => {
  test.each([
    ['GET /proyectos/:id', () => `/proyectos/${proyecto.id}`],
    ['GET /proyectos/:id/perfiles', () => `/proyectos/${proyecto.id}/perfiles`],
    ['GET /proyectos/:id/logros', () => `/proyectos/${proyecto.id}/logros`],
    ['GET /colaboradoras/:id', () => `/colaboradoras/${colaboradora.id}`],
    ['GET /habilidades', () => '/habilidades'],
    ['GET /colectivos', () => '/colectivos'],
  ])('%s responde 200 sin sesión', async (_nombre, ruta) => {
    expect(await pedir({ metodo: 'GET', ruta: ruta() })).toBe(200);
  });
});
