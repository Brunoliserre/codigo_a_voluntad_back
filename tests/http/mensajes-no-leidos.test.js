import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as mensajeService from '../../src/services/mensaje-interno.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// GET /colaboradoras/:id/mensajes/no-leidos: el contador de la cabecera del front. Devuelve
// { total } con la cantidad de mensajes sin leer, sin traer los mensajes.

const ID_INEXISTENTE = '6ac69263-c572-4246-a614-386fa9ffffff';

let servidor;
let baseUrl;
let colectivo;
let proyecto;
let ana;
let beto;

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
  proyecto = await proyectoService.crearProyecto({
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
});

const enviarA = (colaboradora) =>
  mensajeService.enviarMensaje(
    colaboradora.id,
    { proyectoId: proyecto.id, contenido: 'Hola, ¿te sumás?' },
    delColectivo()
  );

const pedir = async (ruta, usuario) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    headers: usuario ? comoUsuario(usuario) : {},
  });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const contar = (usuario = deAna(), colaboradoraId = ana.id) =>
  pedir(`/colaboradoras/${colaboradoraId}/mensajes/no-leidos`, usuario);

describe('GET /colaboradoras/:id/mensajes/no-leidos', () => {
  test('con la bandeja vacía devuelve { total: 0 }', async () => {
    const respuesta = await contar();

    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toEqual({ total: 0 });
  });

  test('cuenta solo los no leídos de la colaboradora, no los leídos ni los de otras', async () => {
    const [primero] = await Promise.all([enviarA(ana), enviarA(ana), enviarA(ana), enviarA(beto)]);
    await mensajeService.actualizarLeido(ana.id, primero.id, true);

    const respuesta = await contar();

    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toEqual({ total: 2 });
  });

  test('coincide con el total del listado filtrado por leido=false', async () => {
    for (let i = 0; i < 12; i++) await enviarA(ana);

    const listado = await pedir(`/colaboradoras/${ana.id}/mensajes?leido=false`, deAna());
    const respuesta = await contar();

    expect(listado.cuerpo.resultados).toHaveLength(10);
    expect(respuesta.cuerpo.total).toBe(listado.cuerpo.total);
    expect(respuesta.cuerpo.total).toBe(12);
  });

  test('con parámetros de query responde 400', async () => {
    const respuesta = await pedir(
      `/colaboradoras/${ana.id}/mensajes/no-leidos?leido=true`,
      deAna()
    );

    expect(respuesta.status).toBe(400);
    expect(respuesta.cuerpo.status).toBe('fail');
  });

  test('otra colaboradora no puede ver el contador ajeno (403)', async () => {
    const respuesta = await contar(deBeto());

    expect(respuesta.status).toBe(403);
  });

  test('un colectivo no puede ver el contador (403)', async () => {
    const respuesta = await contar(delColectivo());

    expect(respuesta.status).toBe(403);
  });

  test('sin sesión responde 401', async () => {
    const respuesta = await contar(null);

    expect(respuesta.status).toBe(401);
  });

  test('un id mal formado responde 403 antes de validar, como la bandeja', async () => {
    const respuesta = await contar(deAna(), 'pepito');

    expect(respuesta.status).toBe(403);
  });

  test('si la colaboradora de la sesión ya no existe responde 404', async () => {
    const fantasma = { id: 'u-x', rol: 'COLABORADORA', colaboradoraId: ID_INEXISTENTE };

    const respuesta = await contar(fantasma, ID_INEXISTENTE);

    expect(respuesta.status).toBe(404);
  });
});
