import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// Las respuestas traen un resumen del colectivo, el proyecto y el perfil además de los ids, así el
// front no tiene que pedir cada uno por separado para mostrar un listado.

let servidor;
let baseUrl;
let colectivo;
let proyecto;
let ana;
let habilidad;

const delColectivo = () => ({ id: 'u-1', rol: 'COLECTIVO', colectivoId: colectivo.id });
const deAna = () => ({ id: 'u-2', rol: 'COLABORADORA', colaboradoraId: ana.id });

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
  habilidad = await habilidadService.crearHabilidad({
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
});

const pedir = async (metodo, ruta, usuario, body) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const resumenDelColectivo = () => ({ id: colectivo.id, nombre: 'Almas Caritativas' });

// En el proyecto el colectivo trae también su ubicación; este es de alcance nacional, así que es null
const resumenParaProyecto = () => ({ ...resumenDelColectivo(), ubicacion: null });

describe('proyectos', () => {
  test('el listado, el detalle y el de un colectivo traen el colectivo dueño', async () => {
    const listado = await pedir('GET', '/proyectos');
    const detalle = await pedir('GET', `/proyectos/${proyecto.id}`);
    const delDueno = await pedir('GET', `/colectivos/${colectivo.id}/proyectos`);

    expect(listado.cuerpo.resultados[0].colectivo).toEqual(resumenParaProyecto());
    expect(detalle.cuerpo.colectivo).toEqual(resumenParaProyecto());
    expect(delDueno.cuerpo.resultados[0].colectivo).toEqual(resumenParaProyecto());
    expect(detalle.cuerpo.colectivoId).toBe(colectivo.id);
  });

  test('al crear y al editar el proyecto, la respuesta también lo trae', async () => {
    const creado = await pedir('POST', '/proyectos', delColectivo(), {
      titulo: 'Otro proyecto',
      descripcion: 'Descripción',
      perfiles: [
        {
          descripcion: 'Backend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 3 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [habilidad.id],
        },
      ],
    });
    const editado = await pedir('PATCH', `/proyectos/${proyecto.id}`, delColectivo(), {
      titulo: 'Nuevo título',
    });

    expect(creado.status).toBe(201);
    expect(creado.cuerpo.colectivo).toEqual(resumenParaProyecto());
    expect(editado.cuerpo.colectivo).toEqual(resumenParaProyecto());
  });
});

describe('mensajes', () => {
  test('al enviar y al listar, el mensaje trae colectivo, proyecto y perfil', async () => {
    const perfil = proyecto.perfiles[0];
    const enviado = await pedir('POST', `/colaboradoras/${ana.id}/mensajes`, delColectivo(), {
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      contenido: 'Hola, ¿te sumás?',
    });
    const bandeja = await pedir('GET', `/colaboradoras/${ana.id}/mensajes`, deAna());

    const esperado = {
      colectivo: resumenDelColectivo(),
      proyecto: { id: proyecto.id, titulo: 'Sitio web institucional' },
      perfil: { id: perfil.id, descripcion: 'Frontend' },
    };
    expect(enviado.status).toBe(201);
    expect(enviado.cuerpo).toMatchObject(esperado);
    expect(bandeja.cuerpo.resultados[0]).toMatchObject(esperado);
    expect(bandeja.cuerpo.resultados[0].proyectoId).toBe(proyecto.id);
  });

  test('un mensaje sin perfil trae perfil null y marcarlo leído conserva los resúmenes', async () => {
    const enviado = await pedir('POST', `/colaboradoras/${ana.id}/mensajes`, delColectivo(), {
      proyectoId: proyecto.id,
      contenido: 'Hola',
    });
    const leido = await pedir(
      'PATCH',
      `/colaboradoras/${ana.id}/mensajes/${enviado.cuerpo.id}`,
      deAna(),
      { leido: true }
    );

    expect(enviado.cuerpo.perfil).toBeNull();
    expect(leido.status).toBe(200);
    expect(leido.cuerpo.colectivo).toEqual(resumenDelColectivo());
    expect(leido.cuerpo.proyecto.id).toBe(proyecto.id);
  });
});
