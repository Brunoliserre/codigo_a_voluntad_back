import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Los filtros de búsqueda de potenciales llevan el prefijo potencialesPara...: así no se confunden con
// filtros de pertenencia (los proyectos DE una colaboradora, las colaboradoras DE un proyecto).

const ID = '6ac69263c572246614386fa9';

let servidor;
let baseUrl;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const obtener = (ruta) => fetch(`${baseUrl}${ruta}`);

describe('búsqueda de potenciales por query params', () => {
  test.each([
    ['proyectos con el nombre viejo', `/proyectos?colaboradoraId=${ID}`],
    ['colaboradoras con los nombres viejos', `/colaboradoras?proyectoId=${ID}&perfilId=${ID}`],
    ['colaboradoras con un solo parámetro', `/colaboradoras?potencialesParaProyectoId=${ID}`],
    ['proyectos con un id mal formado', '/proyectos?potencialesParaColaboradoraId=pepito'],
  ])('%s responde 400', async (_descripcion, ruta) => {
    const respuesta = await obtener(ruta);

    expect(respuesta.status).toBe(400);
  });

  test.each([
    ['proyectos', `/proyectos?potencialesParaColaboradoraId=${ID}`],
    [
      'colaboradoras',
      `/colaboradoras?potencialesParaProyectoId=${ID}&potencialesParaPerfilId=${ID}`,
    ],
  ])('%s con los nombres nuevos pasa la validación (404 por id inexistente)', async (_d, ruta) => {
    const respuesta = await obtener(ruta);

    expect(respuesta.status).toBe(404);
  });
});
