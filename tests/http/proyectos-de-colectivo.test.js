import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// GET /colectivos/:id/proyectos: los proyectos de un colectivo ("Mis proyectos"), paginados y con
// filtro de estado.

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';
const ADMIN = { id: 'admin', rol: 'ADMIN' };

let servidor;
let baseUrl;
let habilidad;
let comedor;
let almas;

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

const enviar = async (metodo, ruta, body, usuario) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const texto = await respuesta.text();
  return { status: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
};

const crearColectivo = async (nombre) =>
  (
    await enviar(
      'POST',
      '/colectivos',
      { nombre, descripcion: `Descripción de ${nombre}`, tipoColectivo: 'ONG' },
      ADMIN
    )
  ).cuerpo;

const sesionDe = (colectivo) => ({
  id: `u-${colectivo.id}`,
  rol: 'COLECTIVO',
  colectivoId: colectivo.id,
});

const crearProyecto = async (colectivo, titulo) =>
  (
    await enviar(
      'POST',
      '/proyectos',
      {
        titulo,
        descripcion: 'Necesitamos ayuda',
        perfiles: [
          {
            descripcion: 'Frontend',
            compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
            modalidades: ['GRATUITA'],
            habilidadesRequeridasIds: [habilidad.id],
          },
        ],
      },
      sesionDe(colectivo)
    )
  ).cuerpo;

const proyectosDe = (colectivo, query = '') =>
  enviar('GET', `/colectivos/${colectivo.id ?? colectivo}/proyectos${query}`);

beforeEach(async () => {
  await limpiarColecciones();

  habilidad = (
    await enviar(
      'POST',
      '/habilidades',
      { titulo: 'Desarrollo Web React', descripcion: 'React' },
      ADMIN
    )
  ).cuerpo;
  comedor = await crearColectivo('Comedor Alegre');
  almas = await crearColectivo('Almas Caritativas');
});

describe('GET /colectivos/:id/proyectos', () => {
  test('responde 200 solo con los proyectos de ese colectivo, sin necesidad de sesión', async () => {
    const turnos = await crearProyecto(comedor, 'Sistema de turnos');
    const web = await crearProyecto(comedor, 'Sitio web');
    await crearProyecto(almas, 'Donaciones online');

    const { status, cuerpo } = await proyectosDe(comedor);

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((p) => p.id)).toEqual([turnos.id, web.id]);
    expect(cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 2, totalPaginas: 1 });
  });

  test('filtra por estado', async () => {
    const turnos = await crearProyecto(comedor, 'Sistema de turnos');
    await crearProyecto(comedor, 'Sitio web');
    await enviar('PATCH', `/proyectos/${turnos.id}`, { estado: 'FINALIZADO' }, sesionDe(comedor));

    const { cuerpo } = await proyectosDe(comedor, '?estado=FINALIZADO');

    expect(cuerpo.total).toBe(1);
    expect(cuerpo.resultados[0]).toMatchObject({ id: turnos.id, estado: 'FINALIZADO' });
  });

  test('pagina los resultados', async () => {
    for (const titulo of ['Uno', 'Dos', 'Tres']) await crearProyecto(comedor, titulo);

    const { cuerpo } = await proyectosDe(comedor, '?pagina=2&limite=2');

    expect(cuerpo.resultados.map((p) => p.titulo)).toEqual(['Tres']);
    expect(cuerpo).toMatchObject({ pagina: 2, limite: 2, total: 3, totalPaginas: 2 });
  });

  test('un colectivo sin proyectos devuelve una página vacía', async () => {
    const { status, cuerpo } = await proyectosDe(almas);

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ resultados: [], pagina: 1, limite: 10, total: 0, totalPaginas: 0 });
  });

  test('responde 404 si el colectivo no existe', async () => {
    expect((await proyectosDe(ID_INEXISTENTE)).status).toBe(404);
  });

  test.each([
    ['con un id mal formado', 'no-es-un-id', ''],
    ['con un estado inválido', null, '?estado=INVENTADO'],
    ['con un parámetro que no admite', null, '?habilidades=["desarrollo_web_react"]'],
    ['con un límite mayor a 50', null, '?limite=51'],
  ])('responde 400 %s', async (_caso, id, query) => {
    expect((await proyectosDe(id ?? comedor, query)).status).toBe(400);
  });
});
