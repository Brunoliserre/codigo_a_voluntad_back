import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { Rol } from '../../src/domain/usuario/rol.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// `pendientes` es la cantidad de postulaciones PENDIENTE de un proyecto. Solo la ve el colectivo
// dueño (en GET /colectivos/:id/proyectos y en GET /proyectos/:id): para cualquier otro, con o sin
// sesión, el campo no existe. Un proyecto sin pendientes del dueño informa 0, nunca null.

let servidor;
let baseUrl;
let dueno;
let otro;
let conPendientes;
let sinPendientes;
let deOtro;

const sesionDe = (colectivo) =>
  comoUsuario({ id: 'u-1', rol: Rol.COLECTIVO, colectivoId: colectivo.id, colaboradoraId: null });

beforeAll(async () => {
  await iniciarMongo();

  const habilidad = await habilidadService.crearHabilidad({
    titulo: 'React',
    descripcion: 'React',
  });
  const nuevoColectivo = (nombre) =>
    colectivoService.crearColectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG' });
  dueno = await nuevoColectivo('Almas Caritativas');
  otro = await nuevoColectivo('Comedor Alegre');

  const nuevoProyecto = (titulo, colectivo) =>
    proyectoService.crearProyecto({
      titulo,
      descripcion: 'Un proyecto',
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
  conPendientes = await nuevoProyecto('Con pendientes', dueno);
  sinPendientes = await nuevoProyecto('Sin pendientes', dueno);
  deOtro = await nuevoProyecto('De otro', otro);

  const postular = async (nickname, proyecto) => {
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname,
      mediosDeContacto: [{ tipo: 'EMAIL', valor: `${nickname}@mail.com` }],
      habilidadIds: [habilidad.id],
    });
    return colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: proyecto.perfiles[0].id,
      colaboradoraId: colaboradora.id,
    });
  };

  // Tres pendientes; las que ya tienen respuesta o se cancelaron no cuentan
  await postular('ana', conPendientes);
  await postular('beto', conPendientes);
  await postular('carla', conPendientes);
  await colaboracionService.aceptar((await postular('dani', conPendientes)).id);
  await colaboracionService.rechazar((await postular('eli', conPendientes)).id);
  await colaboracionService.cancelar((await postular('fede', conPendientes)).id);
  await postular('gina', deOtro);

  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const pedir = async (ruta, headers = {}) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, { headers });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const pendientesPorTitulo = (cuerpo) =>
  Object.fromEntries(cuerpo.resultados.map((p) => [p.titulo, p.pendientes]));

describe('GET /colectivos/:id/proyectos', () => {
  test('al colectivo dueño le cuenta solo las postulaciones PENDIENTE, y 0 si no hay', async () => {
    const { cuerpo } = await pedir(`/colectivos/${dueno.id}/proyectos`, sesionDe(dueno));

    expect(pendientesPorTitulo(cuerpo)).toEqual({ 'Con pendientes': 3, 'Sin pendientes': 0 });
  });

  test('sin sesión no trae el campo', async () => {
    const { status, cuerpo } = await pedir(`/colectivos/${dueno.id}/proyectos`);

    expect(status).toBe(200);
    for (const proyecto of cuerpo.resultados) expect(proyecto).not.toHaveProperty('pendientes');
  });

  test('otro colectivo con sesión no trae el campo', async () => {
    const { cuerpo } = await pedir(`/colectivos/${dueno.id}/proyectos`, sesionDe(otro));

    for (const proyecto of cuerpo.resultados) expect(proyecto).not.toHaveProperty('pendientes');
  });

  test('una colaboradora no lo ve', async () => {
    const colaboradora = comoUsuario({
      id: 'u-2',
      rol: Rol.COLABORADORA,
      colectivoId: null,
      colaboradoraId: 'c-1',
    });

    const { cuerpo } = await pedir(`/colectivos/${dueno.id}/proyectos`, colaboradora);

    for (const proyecto of cuerpo.resultados) expect(proyecto).not.toHaveProperty('pendientes');
  });
});

describe('GET /proyectos/:id', () => {
  test('al colectivo dueño le trae el número de pendientes', async () => {
    const { cuerpo } = await pedir(`/proyectos/${conPendientes.id}`, sesionDe(dueno));
    const vacio = await pedir(`/proyectos/${sinPendientes.id}`, sesionDe(dueno));

    expect(cuerpo.pendientes).toBe(3);
    expect(vacio.cuerpo.pendientes).toBe(0);
  });

  test('a cualquier otro, o sin sesión, no le trae el campo', async () => {
    const sinSesion = await pedir(`/proyectos/${conPendientes.id}`);
    const ajeno = await pedir(`/proyectos/${conPendientes.id}`, sesionDe(otro));

    expect(sinSesion.cuerpo).not.toHaveProperty('pendientes');
    expect(ajeno.cuerpo).not.toHaveProperty('pendientes');
  });

  test('el colectivo no ve las pendientes del proyecto de otro', async () => {
    const { cuerpo } = await pedir(`/proyectos/${deOtro.id}`, sesionDe(dueno));

    expect(cuerpo).not.toHaveProperty('pendientes');
  });
});

describe('el resto de los endpoints de proyectos', () => {
  test('el listado general no trae pendientes ni siquiera para el dueño', async () => {
    const { cuerpo } = await pedir('/proyectos', sesionDe(dueno));

    for (const proyecto of cuerpo.resultados) expect(proyecto).not.toHaveProperty('pendientes');
  });
});
