import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// PATCH de perfiles y logros, GET de un logro y el 409 al quitar un perfil con colaboraciones,
// recorridos por HTTP: rutas, validación del controller y códigos de estado.

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let servidor;
let baseUrl;
let proyecto;
let habilidad;
// Usuario con el que se hace cada pedido: el colectivo dueño del proyecto, salvo que se indique otro
let sesion;

const ADMIN = { id: 'admin', rol: 'ADMIN' };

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

const enviar = async (metodo, ruta, body, usuario = sesion) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const texto = await respuesta.text();
  return { status: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
};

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
  const colectivo = (
    await enviar(
      'POST',
      '/colectivos',
      {
        nombre: 'Almas Caritativas',
        descripcion: 'Ayudamos sin pedir nada a cambio',
        tipoColectivo: 'ONG',
      },
      ADMIN
    )
  ).cuerpo;
  sesion = { id: 'u1', rol: 'COLECTIVO', colectivoId: colectivo.id };
  proyecto = (
    await enviar('POST', '/proyectos', {
      titulo: 'Sitio web institucional',
      descripcion: 'Necesitamos una web para difundir la causa',
      perfiles: [
        {
          descripcion: 'Frontend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [habilidad.id],
        },
      ],
    })
  ).cuerpo;
});

const rutaPerfil = (perfilId = proyecto.perfiles[0].id) =>
  `/proyectos/${proyecto.id}/perfiles/${perfilId}`;

describe('PATCH /proyectos/:id/perfiles/:perfilId', () => {
  test('responde 200 con el perfil actualizado', async () => {
    const { status, cuerpo } = await enviar('PATCH', rutaPerfil(), { descripcion: 'Tester' });

    expect(status).toBe(200);
    expect(cuerpo.descripcion).toBe('Tester');
    expect(cuerpo.modalidades).toEqual(['GRATUITA']);
  });

  test.each([
    ['sin campos', {}],
    ['con un campo no declarado', { titulo: 'Otro' }],
    ['sin habilidades requeridas', { habilidadesRequeridasIds: [] }],
  ])('responde 400 %s', async (_caso, body) => {
    expect((await enviar('PATCH', rutaPerfil(), body)).status).toBe(400);
  });

  test('responde 400 con una habilidad inexistente', async () => {
    const { status } = await enviar('PATCH', rutaPerfil(), {
      habilidadesRequeridasIds: [ID_INEXISTENTE],
    });

    expect(status).toBe(400);
  });

  test('responde 404 si el perfil no existe', async () => {
    const { status } = await enviar('PATCH', rutaPerfil(ID_INEXISTENTE), { descripcion: 'Tester' });

    expect(status).toBe(404);
  });

  test('responde 409 si el proyecto está finalizado', async () => {
    await enviar('PATCH', `/proyectos/${proyecto.id}`, { estado: 'FINALIZADO' });

    expect((await enviar('PATCH', rutaPerfil(), { descripcion: 'Tester' })).status).toBe(409);
  });

  describe('la búsqueda del perfil', () => {
    test('un perfil nuevo trae la búsqueda abierta, sin fecha y recibiendo postulaciones', () => {
      expect(proyecto.perfiles[0]).toMatchObject({
        busquedaAbierta: true,
        busquedaHasta: null,
        aceptaPostulaciones: true,
      });
    });

    test('un proyecto finalizado no recibe postulaciones en ninguno de sus perfiles', async () => {
      await enviar('PATCH', `/proyectos/${proyecto.id}`, { estado: 'FINALIZADO' });

      const perfil = (
        await enviar('GET', `/proyectos/${proyecto.id}/perfiles/${proyecto.perfiles[0].id}`)
      ).cuerpo;
      const leido = (await enviar('GET', `/proyectos/${proyecto.id}`)).cuerpo;

      expect(perfil).toMatchObject({ busquedaAbierta: true, aceptaPostulaciones: false });
      expect(leido.perfiles[0].aceptaPostulaciones).toBe(false);
      expect(leido.aceptaPostulaciones).toBe(false);
    });

    test('cerrarla responde 200 y deja de recibir postulaciones solo ese perfil', async () => {
      const otro = (
        await enviar('POST', `/proyectos/${proyecto.id}/perfiles`, {
          descripcion: 'Backend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [habilidad.id],
        })
      ).cuerpo;

      const { status, cuerpo } = await enviar('PATCH', rutaPerfil(), { busquedaAbierta: false });

      expect(status).toBe(200);
      expect(cuerpo).toMatchObject({ busquedaAbierta: false, aceptaPostulaciones: false });
      const leido = (await enviar('GET', `/proyectos/${proyecto.id}`)).cuerpo;
      expect(leido.perfiles.find((p) => p.id === otro.id).aceptaPostulaciones).toBe(true);
      expect(leido.aceptaPostulaciones).toBe(true);
    });

    test('con una fecha de cierre la guarda y null la quita', async () => {
      const con = await enviar('PATCH', rutaPerfil(), { busquedaHasta: '2099-12-31T23:59:59Z' });
      expect(con.cuerpo.busquedaHasta).toBe('2099-12-31T23:59:59.000Z');

      const sin = await enviar('PATCH', rutaPerfil(), { busquedaHasta: null });
      expect(sin.cuerpo.busquedaHasta).toBeNull();
    });

    test('reabrir con una fecha de cierre pasada responde 422 y no cambia nada', async () => {
      await enviar('PATCH', rutaPerfil(), { busquedaAbierta: false });

      const { status } = await enviar('PATCH', rutaPerfil(), {
        busquedaAbierta: true,
        busquedaHasta: '2020-01-01T00:00:00Z',
      });

      expect(status).toBe(422);
      const leido = (await enviar('GET', `/proyectos/${proyecto.id}`)).cuerpo;
      expect(leido.perfiles[0]).toMatchObject({ busquedaAbierta: false, busquedaHasta: null });
    });

    test.each([
      ['un valor que no es booleano', { busquedaAbierta: 'si' }],
      ['una fecha que no es fecha', { busquedaHasta: 'mañana' }],
    ])('responde 400 con %s', async (_caso, body) => {
      expect((await enviar('PATCH', rutaPerfil(), body)).status).toBe(400);
    });
  });
});

describe('DELETE /proyectos/:id/perfiles/:perfilId', () => {
  test('responde 409 si el perfil tiene colaboraciones', async () => {
    const colaboradora = (
      await enviar(
        'POST',
        '/colaboradoras',
        { nickname: 'devReact', habilidadIds: [habilidad.id] },
        ADMIN
      )
    ).cuerpo;
    await enviar(
      'POST',
      `/proyectos/${proyecto.id}/postulaciones`,
      { perfilId: proyecto.perfiles[0].id },
      { id: 'u-dev', rol: 'COLABORADORA', colaboradoraId: colaboradora.id }
    );

    const { status, cuerpo } = await enviar('DELETE', rutaPerfil());

    expect(status).toBe(409);
    expect(cuerpo.message).toMatch(/colaboraciones/);
    expect((await enviar('GET', rutaPerfil())).status).toBe(200);
  });

  test('responde 204 si no tiene colaboraciones', async () => {
    expect((await enviar('DELETE', rutaPerfil())).status).toBe(204);
  });
});

describe('GET y PATCH /proyectos/:id/logros/:logroId', () => {
  let rutaLogro;

  beforeEach(async () => {
    const logro = (
      await enviar('POST', `/proyectos/${proyecto.id}/logros`, {
        descripcion: 'Primer prototipo',
        porcentajeConcrecion: 30,
      })
    ).cuerpo;
    rutaLogro = `/proyectos/${proyecto.id}/logros/${logro.id}`;
  });

  test('GET responde 200 con el logro', async () => {
    const { status, cuerpo } = await enviar('GET', rutaLogro);

    expect(status).toBe(200);
    expect(cuerpo.descripcion).toBe('Primer prototipo');
  });

  test('GET responde 404 si el logro no existe', async () => {
    const { status } = await enviar('GET', `/proyectos/${proyecto.id}/logros/${ID_INEXISTENTE}`);

    expect(status).toBe(404);
  });

  test('PATCH responde 200 y actualiza el avance del proyecto', async () => {
    const { status, cuerpo } = await enviar('PATCH', rutaLogro, { porcentajeConcrecion: 60 });

    expect(status).toBe(200);
    expect(cuerpo.porcentajeConcrecion).toBe(60);
    expect(cuerpo.descripcion).toBe('Primer prototipo');
    expect((await enviar('GET', `/proyectos/${proyecto.id}`)).cuerpo.porcentajeActual).toBe(60);
  });

  test.each([
    ['sin campos', {}],
    ['con un porcentaje mayor a 100', { porcentajeConcrecion: 120 }],
  ])('PATCH responde 400 %s', async (_caso, body) => {
    expect((await enviar('PATCH', rutaLogro, body)).status).toBe(400);
  });
});
