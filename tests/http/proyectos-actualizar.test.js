import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// PATCH /proyectos/:id de punta a punta: editar los datos y finalizar. La sesión se simula con
// tests/helpers/sesion.js; los 401, 403 y 404 están en autorizacion.test.js

let servidor;
let baseUrl;
let colectivo;
let proyecto;

const delColectivo = (c) => ({ id: `u-${c.id}`, rol: 'COLECTIVO', colectivoId: c.id });

const actualizar = (body) =>
  fetch(`${baseUrl}/${proyecto.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...comoUsuario(delColectivo(colectivo)) },
    body: JSON.stringify(body),
  });

const leer = async () => (await fetch(`${baseUrl}/${proyecto.id}`)).json();

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/proyectos`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

beforeEach(async () => {
  await limpiarColecciones();
  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
  proyecto = await proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    enlaceCodigoFuente: 'https://github.com/almas/web',
    colectivoId: colectivo.id,
    perfiles: [
      {
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [react.id],
      },
    ],
  });
});

describe('PATCH /proyectos/:id', () => {
  test('edita los datos enviados y el GET posterior los muestra', async () => {
    const respuesta = await actualizar({
      titulo: 'Sitio del comedor',
      enlaceSistema: 'https://almas.org',
      enlaceCodigoFuente: null,
    });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({
      id: proyecto.id,
      titulo: 'Sitio del comedor',
      descripcion: 'Necesitamos una web para difundir la causa',
      estado: 'ACTIVO',
    });

    const leido = await leer();
    expect(leido.titulo).toBe('Sitio del comedor');
    expect(leido.enlaceSistema).toBe('https://almas.org');
    expect(leido.enlaceCodigoFuente).toBeNull();
  });

  test('edita y finaliza en el mismo pedido', async () => {
    const respuesta = await actualizar({ descripcion: 'Terminado', estado: 'FINALIZADO' });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({
      descripcion: 'Terminado',
      estado: 'FINALIZADO',
    });
  });

  test.each([
    ['el body vacío', {}],
    ['una URL inválida', { enlaceSistema: 'no-es-una-url' }],
    ['volver a ACTIVO', { estado: 'ACTIVO' }],
    ['una fecha de cierre que no es fecha', { busquedaHasta: 'mañana' }],
  ])('con %s responde 400 y no cambia nada', async (_caso, body) => {
    const respuesta = await actualizar(body);

    expect(respuesta.status).toBe(400);
    const leido = await leer();
    expect(leido.titulo).toBe('Sitio web institucional');
    expect(leido.estado).toBe('ACTIVO');
  });

  test('cerrar la convocatoria responde 200 y deja de aceptar postulaciones', async () => {
    const respuesta = await actualizar({ busquedaAbierta: false });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({
      busquedaAbierta: false,
      aceptaPostulaciones: false,
    });
  });

  test('reabrir con una fecha de cierre pasada responde 422 y no cambia nada', async () => {
    const respuesta = await actualizar({
      busquedaAbierta: true,
      busquedaHasta: '2020-01-01T00:00:00Z',
    });

    expect(respuesta.status).toBe(422);
    expect((await leer()).busquedaHasta).toBeNull();
  });

  test('un proyecto finalizado no se puede editar (409)', async () => {
    await actualizar({ estado: 'FINALIZADO' });

    const respuesta = await actualizar({ titulo: 'Otro' });

    expect(respuesta.status).toBe(409);
    expect((await respuesta.json()).message).toContain('no se puede modificar');
    expect((await leer()).titulo).toBe('Sitio web institucional');
  });
});
