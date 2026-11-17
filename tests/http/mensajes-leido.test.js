import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as mensajeService from '../../src/services/mensaje-interno.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// PATCH /colaboradoras/:id/mensajes/:mensajeId con { leido: true } o { leido: false }: la
// destinataria marca un mensaje como leído y lo puede volver a dejar sin leer.

let servidor;
let baseUrl;
let colectivo;
let ana;
let beto;
let mensaje;

const deAna = () => ({ id: 'u-ana', rol: 'COLABORADORA', colaboradoraId: ana.id });
const deBeto = () => ({ id: 'u-beto', rol: 'COLABORADORA', colaboradoraId: beto.id });
const delColectivo = () => ({ id: 'u-col', rol: 'COLECTIVO', colectivoId: colectivo.id });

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
  const proyecto = await proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    colectivoId: colectivo.id,
    perfiles: [
      {
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [habilidad.id],
      },
    ],
  });
  ana = await colaboradoraService.crearColaboradora({
    nickname: 'ana',
    habilidadIds: [habilidad.id],
    aceptaMensajesInternos: true,
  });
  beto = await colaboradoraService.crearColaboradora({
    nickname: 'beto',
    habilidadIds: [habilidad.id],
    aceptaMensajesInternos: true,
  });
  mensaje = await mensajeService.enviarMensaje(
    ana.id,
    { proyectoId: proyecto.id, contenido: 'Hola, ¿te sumás?' },
    delColectivo()
  );
});

const pedir = async (metodo, ruta, usuario, body) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const marcar = (body, usuario = deAna(), colaboradoraId = ana.id) =>
  pedir('PATCH', `/colaboradoras/${colaboradoraId}/mensajes/${mensaje.id}`, usuario, body);

const idsDeLaBandeja = async (leido) => {
  const { cuerpo } = await pedir(
    'GET',
    `/colaboradoras/${ana.id}/mensajes?leido=${leido}`,
    deAna()
  );
  return cuerpo.resultados.map((m) => m.id);
};

describe('PATCH /colaboradoras/:id/mensajes/:mensajeId', () => {
  test('{ leido: true } lo marca como leído', async () => {
    const respuesta = await marcar({ leido: true });

    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toMatchObject({ id: mensaje.id, leido: true });
    expect(await idsDeLaBandeja(true)).toEqual([mensaje.id]);
  });

  test('{ leido: false } vuelve a dejar sin leer un mensaje leído', async () => {
    await marcar({ leido: true });

    const respuesta = await marcar({ leido: false });

    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toMatchObject({ id: mensaje.id, leido: false });
    expect(await idsDeLaBandeja(false)).toEqual([mensaje.id]);
    expect(await idsDeLaBandeja(true)).toEqual([]);
  });

  test('{ leido: false } sobre uno sin leer responde 200 y lo deja sin leer', async () => {
    const respuesta = await marcar({ leido: false });

    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo.leido).toBe(false);
  });

  test.each([
    ['sin leido', {}],
    ['leido como texto', { leido: 'false' }],
    ['leido numérico', { leido: 0 }],
    ['leido null', { leido: null }],
    ['un campo de más', { leido: false, contenido: 'otro' }],
  ])('responde 400 con un body %s y no cambia el mensaje', async (_caso, body) => {
    await marcar({ leido: true });

    const respuesta = await marcar(body);

    expect(respuesta.status).toBe(400);
    expect(await idsDeLaBandeja(true)).toEqual([mensaje.id]);
  });

  test('otra colaboradora no puede marcarlo como no leído en la bandeja ajena (403)', async () => {
    await marcar({ leido: true });

    const respuesta = await marcar({ leido: false }, deBeto());

    expect(respuesta.status).toBe(403);
    expect(await idsDeLaBandeja(true)).toEqual([mensaje.id]);
  });

  test('un colectivo no puede marcarlo como no leído (403)', async () => {
    const respuesta = await marcar({ leido: false }, delColectivo());

    expect(respuesta.status).toBe(403);
  });

  test('sin sesión responde 401', async () => {
    const respuesta = await marcar({ leido: false }, null);

    expect(respuesta.status).toBe(401);
  });

  test('un mensaje de Ana pedido desde la bandeja de Beto responde 404, como uno inexistente', async () => {
    const ajeno = await marcar({ leido: false }, deBeto(), beto.id);
    const inexistente = await pedir(
      'PATCH',
      `/colaboradoras/${ana.id}/mensajes/6ac69263-c572-4246-a614-386fa9ffffff`,
      deAna(),
      { leido: false }
    );

    expect(ajeno.status).toBe(404);
    expect(inexistente.status).toBe(404);
  });

  test('un mensajeId mal formado responde 400', async () => {
    const respuesta = await pedir('PATCH', `/colaboradoras/${ana.id}/mensajes/pepito`, deAna(), {
      leido: false,
    });

    expect(respuesta.status).toBe(400);
  });
});
