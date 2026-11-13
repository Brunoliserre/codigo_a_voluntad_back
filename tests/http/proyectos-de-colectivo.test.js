import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// GET /colectivos/:id/proyectos es una subcolección pública, como /proyectos/:id/perfiles:
// no necesita sesión, y el colectivo sale de la URL, nunca de la query.

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let servidor;
let baseUrl;
let colectivo;
let otro;
let sinProyectos;
let finalizado;

const nuevoColectivo = (nombre) =>
  colectivoService.crearColectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG' });

beforeAll(async () => {
  await iniciarMongo();

  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  colectivo = await nuevoColectivo('Almas Caritativas');
  otro = await nuevoColectivo('Comedor Alegre');
  sinProyectos = await nuevoColectivo('Recién Llegados');

  const proyecto = (titulo, colectivoId) =>
    proyectoService.crearProyecto({
      titulo,
      descripcion: 'Un proyecto',
      colectivoId,
      perfiles: [
        {
          descripcion: 'Frontend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [react.id],
          habilidadesOpcionalesIds: [],
        },
      ],
    });

  await proyecto('Sitio web', colectivo.id);
  finalizado = await proyecto('Inventario', colectivo.id);
  await proyectoService.finalizarProyecto(finalizado.id);
  await proyecto('Turnos', otro.id);

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api/colectivos`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const obtener = (ruta) => fetch(`${baseUrl}${ruta}`);

describe('GET /colectivos/:id/proyectos', () => {
  test('devuelve solo los proyectos del colectivo, paginados', async () => {
    const respuesta = await obtener(`/${colectivo.id}/proyectos`);

    expect(respuesta.status).toBe(200);
    const pagina = await respuesta.json();
    expect(pagina.resultados.map((p) => p.titulo).sort()).toEqual(['Inventario', 'Sitio web']);
    expect(pagina.resultados.every((p) => p.colectivoId === colectivo.id)).toBe(true);
    expect(pagina).toMatchObject({ pagina: 1, total: 2, totalPaginas: 1 });
  });

  test('admite los filtros del listado general', async () => {
    const respuesta = await obtener(`/${colectivo.id}/proyectos?estado=FINALIZADO`);

    const pagina = await respuesta.json();
    expect(pagina.resultados.map((p) => p.id)).toEqual([finalizado.id]);
    expect(pagina.total).toBe(1);
  });

  test('pagina con pagina y limite', async () => {
    const respuesta = await obtener(`/${colectivo.id}/proyectos?pagina=2&limite=1`);

    const pagina = await respuesta.json();
    expect(pagina.resultados).toHaveLength(1);
    expect(pagina).toMatchObject({ pagina: 2, limite: 1, total: 2, totalPaginas: 2 });
  });

  test('es pública: no pide sesión', async () => {
    const respuesta = await obtener(`/${otro.id}/proyectos`);

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).total).toBe(1);
  });

  test('un colectivo sin proyectos devuelve la página vacía', async () => {
    const respuesta = await obtener(`/${sinProyectos.id}/proyectos`);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({ resultados: [], total: 0 });
  });

  test('un colectivo que no existe responde 404', async () => {
    const respuesta = await obtener(`/${ID_INEXISTENTE}/proyectos`);

    expect(respuesta.status).toBe(404);
  });

  test.each([
    ['un id mal formado', '/no-es-un-id/proyectos'],
    ['un filtro inválido', `/${ID_INEXISTENTE}/proyectos?estado=INVENTADO`],
    ['un límite mayor a 50', `/${ID_INEXISTENTE}/proyectos?limite=51`],
    ['colectivoId en la query', `/${ID_INEXISTENTE}/proyectos?colectivoId=${ID_INEXISTENTE}`],
  ])('%s responde 400', async (_descripcion, ruta) => {
    const respuesta = await obtener(ruta);

    expect(respuesta.status).toBe(400);
  });

  test('otro método responde 405 con Allow', async () => {
    const respuesta = await fetch(`${baseUrl}/${colectivo.id}/proyectos`, { method: 'POST' });

    expect(respuesta.status).toBe(405);
    expect(respuesta.headers.get('allow')).toMatch(/GET/);
  });
});
