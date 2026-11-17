import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Las búsquedas son filtros de la colección: ?habilidades=["codigo", ...] como lista JSON.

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

const obtener = (ruta) => fetch(`${baseUrl}${ruta}`);

const habilidades = (lista) => `habilidades=${encodeURIComponent(JSON.stringify(lista))}`;

describe('búsqueda por habilidades en query params', () => {
  test.each([
    ['colaboradoras con habilidades que no son JSON', '/colaboradoras?habilidades=react'],
    ['proyectos con habilidades que no son una lista', `/proyectos?${habilidades('react')}`],
    ['colaboradoras con una lista vacía', `/colaboradoras?${habilidades([])}`],
    ['proyectos con un estado inválido', '/proyectos?estado=INVENTADO'],
    ['proyectos con aceptaPostulaciones inválido', '/proyectos?aceptaPostulaciones=si'],
    ['proyectos con q vacío', '/proyectos?q='],
    ['colaboradoras con q de solo espacios', '/colaboradoras?q=%20%20'],
    ['colaboradoras con aceptaMensajes inválido', '/colaboradoras?aceptaMensajes=si'],
    ['colectivos con q vacío', '/colectivos?q='],
    ['colectivos con un parámetro desconocido', '/colectivos?desconocido=1'],
    ['colectivos con la página en 0', '/colectivos?pagina=0'],
    ['colectivos con un orden inválido', '/colectivos?orden=alfabetico'],
    ['proyectos con un orden inválido', '/proyectos?orden=alfabetico'],
    ['colaboradoras con un orden inválido', '/colaboradoras?orden=alfabetico'],
    ['colaboradoras con la página en 0', '/colaboradoras?pagina=0'],
    ['proyectos con un límite que no es número', '/proyectos?limite=diez'],
    ['proyectos con un límite mayor a 50', '/proyectos?limite=51'],
  ])('%s responde 400', async (_descripcion, ruta) => {
    const respuesta = await obtener(ruta);

    expect(respuesta.status).toBe(400);
  });

  test.each([
    ['colaboradoras', `/colaboradoras?${habilidades(['desarrollo_web_react'])}`],
    ['proyectos', `/proyectos?${habilidades(['desarrollo_web_react'])}&estado=ACTIVO`],
    ['colaboradoras paginadas', '/colaboradoras?pagina=2&limite=5'],
  ])('%s con un filtro válido responde 200', async (_d, ruta) => {
    const respuesta = await obtener(ruta);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({ resultados: [], total: 0, totalPaginas: 0 });
  });
});

describe('respuesta paginada', () => {
  test('informa la página, el límite y los totales', async () => {
    const respuesta = await obtener('/proyectos?pagina=2&limite=5');

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      resultados: [],
      pagina: 2,
      limite: 5,
      total: 0,
      totalPaginas: 0,
    });
  });

  test('sin parámetros usa la primera página de 10', async () => {
    const respuesta = await obtener('/colaboradoras');

    expect(await respuesta.json()).toMatchObject({ pagina: 1, limite: 10 });
  });
});
