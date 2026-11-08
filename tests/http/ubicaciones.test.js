import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as geoSnapshot from '../../src/clients/geo.snapshot.js';

// Las ubicaciones salen del snapshot en memoria: se carga uno chico sin pasar por Geo ni por Mongo.
// El respaldo que escribe guardar() va a una carpeta temporal, no a data/ del repositorio.
const carpeta = await mkdtemp(path.join(tmpdir(), 'ubicaciones-'));
process.env.GEO_SNAPSHOT_ARCHIVO = path.join(carpeta, 'geo-snapshot.json');

const cordoba = { id: '14', nombre: 'Córdoba' };
const mendoza = { id: '50', nombre: 'Mendoza' };

const localidades = [
  {
    id: '1401401002',
    nombre: 'La Floresta',
    provincia: cordoba,
    municipio: { id: '140077', nombre: 'Córdoba' },
  },
  {
    id: '1401401001',
    nombre: 'Alta Córdoba',
    provincia: cordoba,
    municipio: { id: '140077', nombre: 'Córdoba' },
  },
  { id: '5000701001', nombre: 'Godoy Cruz', provincia: mendoza, municipio: null },
];

let servidor;
let baseUrl;

beforeAll(async () => {
  await geoSnapshot.guardar(new Map(localidades.map((l) => [l.id, l])));
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/ubicaciones`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await rm(carpeta, { recursive: true, force: true });
  delete process.env.GEO_SNAPSHOT_ARCHIVO;
});

describe('GET /ubicaciones/provincias', () => {
  test('devuelve las provincias sin repetir y ordenadas por nombre', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias`);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual([cordoba, mendoza]);
  });

  test('otro método responde 405 con Allow', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias`, { method: 'POST' });

    expect(respuesta.status).toBe(405);
    expect(respuesta.headers.get('allow')).toMatch(/GET/);
  });
});

describe('GET /ubicaciones/provincias/:provinciaId/localidades', () => {
  test('devuelve las localidades de la provincia ordenadas por nombre', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias/14/localidades`);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual([
      { id: '1401401001', nombre: 'Alta Córdoba', municipio: { id: '140077', nombre: 'Córdoba' } },
      { id: '1401401002', nombre: 'La Floresta', municipio: { id: '140077', nombre: 'Córdoba' } },
    ]);
  });

  test('una localidad sin municipio lo devuelve en null', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias/50/localidades`);

    expect(await respuesta.json()).toEqual([
      { id: '5000701001', nombre: 'Godoy Cruz', municipio: null },
    ]);
  });

  test('una provincia que no existe responde 404', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias/99/localidades`);

    expect(respuesta.status).toBe(404);
  });

  test('un id de provincia mal formado responde 400', async () => {
    const respuesta = await fetch(`${baseUrl}/provincias/abc/localidades`);

    expect(respuesta.status).toBe(400);
  });
});
