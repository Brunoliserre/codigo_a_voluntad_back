import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// GET /colaboradoras/:id/contacto (quién puede ver el contacto) y las colaboraciones que figuran en
// GET /proyectos/:id y GET /colaboradoras/:id. Todo el flujo pasa por HTTP: la postulación, la
// aceptación y la baja son las que dan y quitan el acceso. La sesión se simula con
// tests/helpers/sesion.js

const ID_INEXISTENTE = '6ac69263-c572-4246-a614-386fa9000000';

let servidor;
let baseUrl;
let colectivo;
let otroColectivo;
let proyecto;
let otroProyecto;
let ana;
let beto;
let carla;

const delColectivo = (c) => ({ id: `u-${c.id}`, rol: 'COLECTIVO', colectivoId: c.id });
const deLaColaboradora = (c) => ({ id: `u-${c.id}`, rol: 'COLABORADORA', colaboradoraId: c.id });
const ADMIN = { id: 'u-admin', rol: 'ADMIN' };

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

const datosProyecto = (colectivoId, habilidadId, titulo) => ({
  titulo,
  descripcion: 'Necesitamos una web para difundir la causa',
  colectivoId,
  perfiles: [
    {
      descripcion: 'Frontend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [habilidadId],
    },
  ],
});

const nuevaColaboradora = (nickname, habilidadId) =>
  colaboradoraService.crearColaboradora({
    nickname,
    mediosDeContacto: [{ tipo: 'EMAIL', valor: `${nickname}@mail.com` }],
    habilidadIds: [habilidadId],
  });

beforeEach(async () => {
  await limpiarColecciones();

  const habilidad = await habilidadService.crearHabilidad({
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
  proyecto = await proyectoService.crearProyecto(
    datosProyecto(colectivo.id, habilidad.id, 'Sitio web institucional')
  );
  otroProyecto = await proyectoService.crearProyecto(
    datosProyecto(otroColectivo.id, habilidad.id, 'Sistema del comedor')
  );
  ana = await nuevaColaboradora('ana', habilidad.id);
  beto = await nuevaColaboradora('beto', habilidad.id);
  carla = await nuevaColaboradora('carla', habilidad.id);
});

const pedir = async (metodo, ruta, { body, usuario } = {}) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json().catch(() => null) };
};

const postularse = async (colaboradora, aProyecto = proyecto, extra = {}) => {
  const { status, cuerpo } = await pedir('POST', `/proyectos/${aProyecto.id}/postulaciones`, {
    body: { perfilId: aProyecto.perfiles[0].id, ...extra },
    usuario: deLaColaboradora(colaboradora),
  });
  expect(status).toBe(201);
  return cuerpo;
};

// El colectivo dueño del proyecto cambia el estado de una postulación (ACEPTADA, FINALIZADA, ...)
const resolver = async (postulacion, estado, aProyecto = proyecto, dueno = colectivo) => {
  const { status } = await pedir(
    'PATCH',
    `/proyectos/${aProyecto.id}/postulaciones/${postulacion.id}`,
    { body: { estado }, usuario: delColectivo(dueno) }
  );
  expect(status).toBe(200);
};

const verContacto = (colaboradora, usuario) =>
  pedir('GET', `/colaboradoras/${colaboradora.id}/contacto`, { usuario });

describe('GET /colaboradoras/:id/contacto', () => {
  test('sin sesión responde 401', async () => {
    expect((await verContacto(ana)).status).toBe(401);
  });

  test('con un id mal formado responde 400', async () => {
    const { status } = await pedir('GET', '/colaboradoras/pepito/contacto', {
      usuario: deLaColaboradora(ana),
    });

    expect(status).toBe(400);
  });

  test('si la colaboradora no existe responde 404', async () => {
    const { status } = await pedir('GET', `/colaboradoras/${ID_INEXISTENTE}/contacto`, {
      usuario: delColectivo(colectivo),
    });

    expect(status).toBe(404);
  });

  test('la propia colaboradora ve sus medios con el valor', async () => {
    const { status, cuerpo } = await verContacto(ana, deLaColaboradora(ana));

    expect(status).toBe(200);
    expect(cuerpo).toEqual({
      colaboradoraId: ana.id,
      nombreVisible: 'ana',
      medioPreferido: null,
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'ana@mail.com' }],
    });
  });

  test('otra colaboradora recibe 403', async () => {
    const { status, cuerpo } = await verContacto(ana, deLaColaboradora(beto));

    expect(status).toBe(403);
    expect(cuerpo.message).toMatch(/contacto/);
  });

  test('un admin recibe 403', async () => {
    expect((await verContacto(ana, ADMIN)).status).toBe(403);
  });

  test('un colectivo sin ninguna colaboración con ella recibe 403', async () => {
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);
  });

  test('el colectivo recién tiene acceso al aceptar, y lo pierde con la baja', async () => {
    const postulacion = await postularse(ana);

    // Pendiente: los datos todavía no se comparten
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);

    await resolver(postulacion, 'ACEPTADA');
    const aceptada = await verContacto(ana, delColectivo(colectivo));
    expect(aceptada.status).toBe(200);
    expect(aceptada.cuerpo.mediosDeContacto).toEqual([{ tipo: 'EMAIL', valor: 'ana@mail.com' }]);

    await resolver(postulacion, 'FINALIZADA');
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);
  });

  test('el colectivo pierde el acceso cuando finaliza el proyecto', async () => {
    await resolver(await postularse(ana), 'ACEPTADA');
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(200);

    const { status } = await pedir('PATCH', `/proyectos/${proyecto.id}`, {
      body: { estado: 'FINALIZADO' },
      usuario: delColectivo(colectivo),
    });

    expect(status).toBe(200);
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);
  });

  test('una postulación rechazada no da acceso', async () => {
    await resolver(await postularse(ana), 'RECHAZADA');

    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);
  });

  test('la aceptación en un proyecto ajeno no le da acceso a otro colectivo', async () => {
    await resolver(await postularse(ana, otroProyecto), 'ACEPTADA', otroProyecto, otroColectivo);

    expect((await verContacto(ana, delColectivo(otroColectivo))).status).toBe(200);
    expect((await verContacto(ana, delColectivo(colectivo))).status).toBe(403);
  });

  test('responde 405 a un método no declarado', async () => {
    const { status } = await pedir('PATCH', `/colaboradoras/${ana.id}/contacto`, {
      body: {},
      usuario: deLaColaboradora(ana),
    });

    expect(status).toBe(405);
  });
});

describe('colaboraciones en el proyecto y en la colaboradora', () => {
  // ana colabora a la vista, beto en forma anónima y carla solo se postuló
  const armarEscenario = async () => {
    const deAna = await postularse(ana);
    const deBeto = await postularse(beto, proyecto, { anonima: true });
    await postularse(carla);
    await resolver(deAna, 'ACEPTADA');
    await resolver(deBeto, 'ACEPTADA');
    return { deAna, deBeto };
  };

  test('el proyecto muestra a quienes participan; la anónima sin decir quién es', async () => {
    const { deAna, deBeto } = await armarEscenario();

    const { status, cuerpo } = await pedir('GET', `/proyectos/${proyecto.id}`);

    expect(status).toBe(200);
    const porId = Object.fromEntries(cuerpo.colaboraciones.map((c) => [c.id, c]));
    expect(Object.keys(porId).sort()).toEqual([deAna.id, deBeto.id].sort());
    expect(porId[deAna.id]).toMatchObject({
      estado: 'ACEPTADA',
      perfilId: proyecto.perfiles[0].id,
      anonima: false,
      colaboradora: { id: ana.id, nombreVisible: 'ana' },
      fechaFin: null,
    });
    expect(porId[deAna.id].fechaInicio).toEqual(expect.any(String));
    expect(porId[deBeto.id]).toMatchObject({ anonima: true, colaboradora: null });
  });

  test('al finalizar el proyecto, quienes participaban figuran como participación finalizada', async () => {
    const { deAna, deBeto } = await armarEscenario();

    const { status, cuerpo } = await pedir('PATCH', `/proyectos/${proyecto.id}`, {
      body: { estado: 'FINALIZADO' },
      usuario: delColectivo(colectivo),
    });

    expect(status).toBe(200);
    const porId = Object.fromEntries(cuerpo.colaboraciones.map((c) => [c.id, c]));
    expect(Object.keys(porId).sort()).toEqual([deAna.id, deBeto.id].sort());
    for (const colaboracion of cuerpo.colaboraciones) {
      expect(colaboracion.estado).toBe('FINALIZADA');
      expect(colaboracion.fechaFin).toEqual(expect.any(String));
    }
  });

  test('al finalizar el proyecto, la pendiente queda cancelada por el cierre', async () => {
    await armarEscenario();
    await pedir('PATCH', `/proyectos/${proyecto.id}`, {
      body: { estado: 'FINALIZADO' },
      usuario: delColectivo(colectivo),
    });

    const { status, cuerpo } = await pedir('GET', `/colaboradoras/${carla.id}/postulaciones`, {
      usuario: deLaColaboradora(carla),
    });

    expect(status).toBe(200);
    expect(cuerpo.resultados).toEqual([
      expect.objectContaining({ estado: 'CANCELADA', bajaPor: 'CIERRE_DEL_PROYECTO' }),
    ]);
  });

  test('una postulación pendiente no figura en el proyecto', async () => {
    await postularse(carla);

    const { cuerpo } = await pedir('GET', `/proyectos/${proyecto.id}`);

    expect(cuerpo.colaboraciones).toEqual([]);
  });

  test('el perfil de la colaboradora muestra su historial público', async () => {
    const { deAna } = await armarEscenario();

    const { status, cuerpo } = await pedir('GET', `/colaboradoras/${ana.id}`);

    expect(status).toBe(200);
    expect(cuerpo.colaboraciones).toEqual([
      expect.objectContaining({
        id: deAna.id,
        estado: 'ACEPTADA',
        proyectoId: proyecto.id,
        proyectoTitulo: 'Sitio web institucional',
        perfilDescripcion: 'Frontend',
      }),
    ]);
  });

  test('en el perfil no figura una colaboración anónima ni una postulación pendiente', async () => {
    await armarEscenario();

    const deBeto = await pedir('GET', `/colaboradoras/${beto.id}`);
    const deCarla = await pedir('GET', `/colaboradoras/${carla.id}`);

    expect(deBeto.cuerpo.colaboraciones).toEqual([]);
    expect(deCarla.cuerpo.colaboraciones).toEqual([]);
  });

  test('después de la baja sigue figurando, como FINALIZADA', async () => {
    const { deAna } = await armarEscenario();
    await resolver(deAna, 'FINALIZADA');

    const delProyecto = await pedir('GET', `/proyectos/${proyecto.id}`);
    const deLaPersona = await pedir('GET', `/colaboradoras/${ana.id}`);

    const enProyecto = delProyecto.cuerpo.colaboraciones.find((c) => c.id === deAna.id);
    expect(enProyecto.estado).toBe('FINALIZADA');
    expect(enProyecto.fechaFin).toEqual(expect.any(String));
    expect(deLaPersona.cuerpo.colaboraciones.map((c) => c.estado)).toEqual(['FINALIZADA']);
  });

  test('los listados también traen las colaboraciones de cada item', async () => {
    const { deAna, deBeto } = await armarEscenario();

    const proyectos = await pedir('GET', '/proyectos');
    const colaboradoras = await pedir('GET', '/colaboradoras');

    const elProyecto = proyectos.cuerpo.resultados.find((p) => p.id === proyecto.id);
    const elOtro = proyectos.cuerpo.resultados.find((p) => p.id === otroProyecto.id);
    expect(elProyecto.colaboraciones.map((c) => c.id).sort()).toEqual([deAna.id, deBeto.id].sort());
    expect(elOtro.colaboraciones).toEqual([]);

    const historiales = Object.fromEntries(
      colaboradoras.cuerpo.resultados.map((c) => [c.nickname, c.colaboraciones.map((x) => x.id)])
    );
    expect(historiales).toEqual({ ana: [deAna.id], beto: [], carla: [] });
  });

  test('finalizar el proyecto devuelve el proyecto con sus colaboraciones', async () => {
    const { deAna } = await armarEscenario();

    const { status, cuerpo } = await pedir('PATCH', `/proyectos/${proyecto.id}`, {
      body: { estado: 'FINALIZADO' },
      usuario: delColectivo(colectivo),
    });

    expect(status).toBe(200);
    expect(cuerpo.colaboraciones.map((c) => c.id)).toContain(deAna.id);
  });
});
