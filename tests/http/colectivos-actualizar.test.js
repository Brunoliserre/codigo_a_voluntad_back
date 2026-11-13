import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as geoSnapshot from '../../src/clients/geo.snapshot.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// PATCH /colectivos/:id de punta a punta: la sesión se simula con tests/helpers/sesion.js y la
// localidad sale de un snapshot chico, sin pasar por Geo. El respaldo que escribe guardar() va a
// una carpeta temporal, no a data/ del repositorio. Los 401 y 403 están en autorizacion.test.js
const carpeta = await mkdtemp(path.join(tmpdir(), 'colectivos-'));
process.env.GEO_SNAPSHOT_ARCHIVO = path.join(carpeta, 'geo-snapshot.json');

const LA_FLORESTA = {
  id: '1401401002',
  nombre: 'La Floresta',
  provincia: { id: '14', nombre: 'Córdoba' },
  municipio: { id: '140077', nombre: 'Córdoba' },
};

let servidor;
let baseUrl;
let colectivo;

const delColectivo = (c) => ({ id: `u-${c.id}`, rol: 'COLECTIVO', colectivoId: c.id });

const actualizar = (body) =>
  fetch(`${baseUrl}/${colectivo.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...comoUsuario(delColectivo(colectivo)) },
    body: JSON.stringify(body),
  });

beforeAll(async () => {
  await iniciarMongo();
  await geoSnapshot.guardar(new Map([[LA_FLORESTA.id, LA_FLORESTA]]));
  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/colectivos`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
  await rm(carpeta, { recursive: true, force: true });
});

beforeEach(async () => {
  await limpiarColecciones();
  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
});

describe('PATCH /colectivos/:id', () => {
  test('cambia los campos enviados y el GET posterior los muestra', async () => {
    const respuesta = await actualizar({ descripcion: 'Merendero', tipoColectivo: 'ASAMBLEA' });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({
      id: colectivo.id,
      nombre: 'Almas Caritativas',
      descripcion: 'Merendero',
      tipoColectivo: 'ASAMBLEA',
    });

    const leido = await (await fetch(`${baseUrl}/${colectivo.id}`)).json();
    expect(leido.descripcion).toBe('Merendero');
    expect(leido.tipoColectivo).toBe('ASAMBLEA');
  });

  test('una localidad nueva vuelve con los nombres de Geo', async () => {
    const respuesta = await actualizar({ localidadId: LA_FLORESTA.id });

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).ubicacion).toEqual({
      provincia: { id: '14', nombre: 'Córdoba' },
      municipio: { id: '140077', nombre: 'Córdoba' },
      localidad: { id: LA_FLORESTA.id, nombre: 'La Floresta' },
    });
  });

  test('localidadId en null deja al colectivo sin ubicación', async () => {
    await actualizar({ localidadId: LA_FLORESTA.id });

    const respuesta = await actualizar({ localidadId: null });

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).ubicacion).toBeNull();
  });

  test.each([
    ['el body vacío', {}],
    ['un campo desconocido', { ubicacion: 'CABA' }],
    ['un tipo de colectivo inexistente', { tipoColectivo: 'CLUB' }],
    ['una localidad que no está en Geo', { localidadId: '9999999999' }],
  ])('con %s responde 400 y no cambia nada', async (_caso, body) => {
    const respuesta = await actualizar(body);

    expect(respuesta.status).toBe(400);
    const leido = await (await fetch(`${baseUrl}/${colectivo.id}`)).json();
    expect(leido.descripcion).toBe('Ayudamos sin pedir nada a cambio');
    expect(leido.ubicacion).toBeNull();
  });
});
