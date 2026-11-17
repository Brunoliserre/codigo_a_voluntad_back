import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { Colectivo } from '../../src/domain/colectivo/colectivo.js';
import { Ubicacion } from '../../src/domain/colectivo/ubicacion.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// GET /proyectos?provincia=: la ubicación vive en el colectivo, así que el filtro cruza las dos
// colecciones. Un colectivo de alcance nacional actúa en todas las provincias. Estos tests no cargan
// el snapshot de Geo: la ubicación sale con los ids y los nombres en null, sin romper el listado.

const CORDOBA = '14';
const SANTA_FE = '82';
const MENDOZA = '50';

let servidor;
let baseUrl;

const guardarColectivo = (nombre, ubicacion) =>
  colectivoService.guardar(
    new Colectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG', ubicacion })
  );

const enProvincia = (provinciaId) =>
  new Ubicacion({
    provinciaId,
    municipioId: `${provinciaId}077`,
    localidadId: `${provinciaId}0140`,
  });

const crearProyecto = (titulo, colectivo) =>
  proyectoService.crearProyecto({ titulo, descripcion: 'Un proyecto', colectivoId: colectivo.id });

beforeAll(async () => {
  await iniciarMongo();

  const cordobes = await guardarColectivo('Colectivo cordobés', enProvincia(CORDOBA));
  const santafesino = await guardarColectivo('Colectivo santafesino', enProvincia(SANTA_FE));
  const nacional = await guardarColectivo('Colectivo nacional', null);
  // Una ubicación sin provincia también es de alcance nacional
  const nacionalSinProvincia = await guardarColectivo('Nacional sin provincia', new Ubicacion({}));

  await crearProyecto('Proyecto de Córdoba', cordobes);
  await crearProyecto('Proyecto de Santa Fe', santafesino);
  await crearProyecto('Proyecto nacional', nacional);
  await crearProyecto('Proyecto nacional con ubicación vacía', nacionalSinProvincia);

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const pedir = async (ruta) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`);
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const titulos = (cuerpo) => cuerpo.resultados.map((p) => p.titulo).sort();

describe('GET /proyectos?provincia=', () => {
  test('devuelve los de colectivos de esa provincia y los de alcance nacional', async () => {
    const { status, cuerpo } = await pedir(`/proyectos?provincia=${CORDOBA}`);

    expect(status).toBe(200);
    expect(titulos(cuerpo)).toEqual([
      'Proyecto de Córdoba',
      'Proyecto nacional',
      'Proyecto nacional con ubicación vacía',
    ]);
  });

  test('no mezcla los de otras provincias', async () => {
    const { cuerpo } = await pedir(`/proyectos?provincia=${SANTA_FE}`);

    expect(titulos(cuerpo)).not.toContain('Proyecto de Córdoba');
    expect(titulos(cuerpo)).toContain('Proyecto de Santa Fe');
  });

  test('una provincia sin colectivos propios devuelve solo los nacionales', async () => {
    const { status, cuerpo } = await pedir(`/proyectos?provincia=${MENDOZA}`);

    expect(status).toBe(200);
    expect(titulos(cuerpo)).toEqual(['Proyecto nacional', 'Proyecto nacional con ubicación vacía']);
  });

  test('el total y la paginación cuentan solo lo filtrado', async () => {
    const { cuerpo } = await pedir(`/proyectos?provincia=${CORDOBA}&limite=2&pagina=2`);

    expect(cuerpo.total).toBe(3);
    expect(cuerpo.totalPaginas).toBe(2);
    expect(cuerpo.resultados).toHaveLength(1);
  });

  test('sin el filtro devuelve todos', async () => {
    const { cuerpo } = await pedir('/proyectos');

    expect(cuerpo.total).toBe(4);
  });

  test('se combina con los demás filtros', async () => {
    const { cuerpo } = await pedir(`/proyectos?provincia=${CORDOBA}&q=nacional`);

    expect(titulos(cuerpo)).toEqual(['Proyecto nacional', 'Proyecto nacional con ubicación vacía']);
  });

  test('un id de provincia mal formado responde 400 con DATOS_INVALIDOS', async () => {
    const { status, cuerpo } = await pedir('/proyectos?provincia=cordoba');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(cuerpo.errores).toEqual([{ campo: 'provincia', mensaje: expect.any(String) }]);
  });
});

describe('ubicación del colectivo en cada proyecto', () => {
  const colectivoDe = async (titulo) => {
    const { cuerpo } = await pedir(`/proyectos?q=${encodeURIComponent(titulo)}`);
    return cuerpo.resultados.find((p) => p.titulo === titulo).colectivo;
  };

  test('un colectivo de una provincia trae su ubicación', async () => {
    const colectivo = await colectivoDe('Proyecto de Córdoba');

    expect(colectivo.ubicacion.provincia.id).toBe(CORDOBA);
    expect(colectivo.ubicacion.municipio.id).toBe('14077');
    expect(colectivo.ubicacion.localidad.id).toBe('140140');
  });

  test('sin el snapshot de Geo, los nombres vienen en null y el listado no falla', async () => {
    const { ubicacion } = await colectivoDe('Proyecto de Córdoba');

    expect(ubicacion.provincia.nombre).toBeNull();
    expect(ubicacion.localidad.nombre).toBeNull();
  });

  test('un colectivo de alcance nacional trae ubicacion null', async () => {
    expect((await colectivoDe('Proyecto nacional')).ubicacion).toBeNull();
    expect((await colectivoDe('Proyecto nacional con ubicación vacía')).ubicacion).toBeNull();
  });

  test('el detalle del proyecto también la trae', async () => {
    const { cuerpo: lista } = await pedir('/proyectos?q=Santa Fe');
    const { cuerpo } = await pedir(`/proyectos/${lista.resultados[0].id}`);

    expect(cuerpo.colectivo.ubicacion.provincia.id).toBe(SANTA_FE);
  });
});
