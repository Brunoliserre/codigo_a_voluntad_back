import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// PATCH /colaboradoras/:id de punta a punta, con los datos del perfil. La sesión se simula con
// tests/helpers/sesion.js; los 401 y 403 están en autorizacion.test.js

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let servidor;
let baseUrl;
let colaboradora;
let react;

const deLaColaboradora = (c) => ({ id: `u-${c.id}`, rol: 'COLABORADORA', colaboradoraId: c.id });

const actualizar = (body) =>
  fetch(`${baseUrl}/${colaboradora.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...comoUsuario(deLaColaboradora(colaboradora)) },
    body: JSON.stringify(body),
  });

const leer = async () => (await fetch(`${baseUrl}/${colaboradora.id}`)).json();

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/colaboradoras`;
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
  colaboradora = await colaboradoraService.crearColaboradora({
    nickname: 'devReact',
    presentacion: 'Hola',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'dev@mail.com' }],
  });
});

describe('PATCH /colaboradoras/:id con los datos del perfil', () => {
  test('cambia los datos enviados y el GET posterior los muestra', async () => {
    const respuesta = await actualizar({
      nombre: 'Ana',
      apellido: 'Pérez',
      presentacion: null,
      pronombres: [{ pronombre: 'ELLA' }],
      habilidadIds: [react.id],
    });

    expect(respuesta.status).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo).toMatchObject({ id: colaboradora.id, nickname: 'devReact', nombre: 'Ana' });
    expect(cuerpo.habilidades.map((h) => h.id)).toEqual([react.id]);

    const leida = await leer();
    expect(leida.apellido).toBe('Pérez');
    expect(leida.presentacion).toBeNull();
    expect(leida.habilidades.map((h) => h.id)).toEqual([react.id]);
  });

  test('puede pasar del nickname a nombre y apellido en un mismo pedido', async () => {
    const respuesta = await actualizar({ nickname: null, nombre: 'Ana', apellido: 'Pérez' });

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).nickname).toBeNull();
  });

  test.each([
    ['borrar el nickname sin nombre y apellido', { nickname: null }, 422],
    ['una habilidad inexistente', { habilidadIds: [ID_INEXISTENTE] }, 400],
    ['un campo desconocido', { email: 'otra@mail.com' }, 400],
    ['un medio de contacto inválido', { mediosDeContacto: [{ tipo: 'FAX', valor: '1' }] }, 400],
    ['un WhatsApp con letras', { mediosDeContacto: [{ tipo: 'WHATSAPP', valor: '11 abcd' }] }, 400],
    ['la URL de GitHub en vez del usuario', { cuentaGithub: 'https://github.com/ana' }, 400],
    ['una presentación demasiado larga', { presentacion: 'a'.repeat(1001) }, 400],
    [
      'dos medios de contacto del mismo tipo',
      {
        mediosDeContacto: [
          { tipo: 'EMAIL', valor: 'a@mail.com' },
          { tipo: 'EMAIL', valor: 'b@mail.com' },
        ],
      },
      400,
    ],
  ])('con %s responde %i y no cambia nada', async (_caso, body, status) => {
    const respuesta = await actualizar(body);

    expect(respuesta.status).toBe(status);
    const leida = await leer();
    expect(leida.nickname).toBe('devReact');
    expect(leida.presentacion).toBe('Hola');
    expect(leida.habilidades).toEqual([]);
  });
});
