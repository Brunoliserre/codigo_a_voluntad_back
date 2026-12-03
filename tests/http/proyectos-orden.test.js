import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// GET /proyectos?orden= y GET /colectivos/:id/proyectos?orden=: además de recientes y antiguos,
// se ordena por titulo (A-Z), avance (el que más avanzó primero) y cierre (el que primero cierra la
// búsqueda de uno de sus perfiles abiertos). Todos desempatan igual, así que las páginas no se mezclan.

const EN_DIAS = (dias) => new Date(Date.now() + dias * 24 * 60 * 60 * 1000);

let servidor;
let baseUrl;
let colectivo;

// La búsqueda es de cada perfil: el cierre de un proyecto sale de los suyos
const perfil = (extra = {}) => ({
  descripcion: 'Un perfil',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [],
  ...extra,
});

const crearProyecto = async (titulo, { logros = [], perfiles = [perfil()] } = {}) => {
  const proyecto = await proyectoService.crearProyecto({
    titulo,
    descripcion: 'Un proyecto',
    colectivoId: colectivo.id,
    perfiles,
  });
  for (const porcentajeConcrecion of logros) {
    await proyectoService.agregarLogro(proyecto.id, {
      descripcion: 'Un avance',
      porcentajeConcrecion,
    });
  }
  return proyecto;
};

beforeAll(async () => {
  await iniciarMongo();
  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Una causa',
    tipoColectivo: 'ONG',
  });

  // Se crean en este orden (el último es el más reciente). El avance es el del último logro:
  // Zapatería tuvo 90 y volvió a 50
  // árbol de turnos tiene otro perfil con una fecha más cercana, pero cerrado: no cuenta
  await crearProyecto('árbol de turnos', {
    logros: [30],
    perfiles: [
      perfil({ busquedaHasta: EN_DIAS(10) }),
      perfil({ busquedaAbierta: false, busquedaHasta: EN_DIAS(1) }),
    ],
  });
  await crearProyecto('Biblioteca', {
    logros: [80],
    perfiles: [perfil({ busquedaHasta: EN_DIAS(3) })],
  });
  await crearProyecto('cocina comunitaria');
  await crearProyecto('Zapatería', {
    logros: [90, 50],
    perfiles: [perfil({ busquedaHasta: new Date('2020-01-01T00:00:00Z') })],
  });
  await crearProyecto('Archivo', { logros: [10] });

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const titulos = async (ruta) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`);
  expect(respuesta.status).toBe(200);
  return (await respuesta.json()).resultados.map((p) => p.titulo);
};

describe('GET /proyectos?orden=', () => {
  test('recientes (por defecto) y antiguos siguen el orden de alta', async () => {
    const recientes = [
      'Archivo',
      'Zapatería',
      'cocina comunitaria',
      'Biblioteca',
      'árbol de turnos',
    ];

    expect(await titulos('/proyectos')).toEqual(recientes);
    expect(await titulos('/proyectos?orden=recientes')).toEqual(recientes);
    expect(await titulos('/proyectos?orden=antiguos')).toEqual([...recientes].reverse());
  });

  test('titulo ordena de la A a la Z sin distinguir mayúsculas ni acentos', async () => {
    expect(await titulos('/proyectos?orden=titulo')).toEqual([
      'árbol de turnos',
      'Archivo',
      'Biblioteca',
      'cocina comunitaria',
      'Zapatería',
    ]);
  });

  test('avance pone primero al que más avanzó, según su último logro (0 sin logros)', async () => {
    expect(await titulos('/proyectos?orden=avance')).toEqual([
      'Biblioteca',
      'Zapatería',
      'árbol de turnos',
      'Archivo',
      'cocina comunitaria',
    ]);
  });

  test('cierre: primero la convocatoria que vence antes, después sin fecha y al final las vencidas', async () => {
    expect(await titulos('/proyectos?orden=cierre')).toEqual([
      'Biblioteca',
      'árbol de turnos',
      'Archivo',
      'cocina comunitaria',
      'Zapatería',
    ]);
  });

  test.each(['titulo', 'avance', 'cierre'])(
    'con orden=%s las páginas no repiten ni pierden resultados',
    async (orden) => {
      const completo = await titulos(`/proyectos?orden=${orden}`);
      const primera = await titulos(`/proyectos?orden=${orden}&limite=2&pagina=1`);
      const segunda = await titulos(`/proyectos?orden=${orden}&limite=2&pagina=2`);
      const tercera = await titulos(`/proyectos?orden=${orden}&limite=2&pagina=3`);

      expect([...primera, ...segunda, ...tercera]).toEqual(completo);
      expect(tercera).toHaveLength(1);
    }
  );

  test('se combina con los filtros y el total cuenta solo lo filtrado', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos?orden=avance&aceptaPostulaciones=true`);
    const cuerpo = await respuesta.json();

    // Zapatería tiene la convocatoria vencida: no acepta postulaciones
    expect(cuerpo.resultados.map((p) => p.titulo)).toEqual([
      'Biblioteca',
      'árbol de turnos',
      'Archivo',
      'cocina comunitaria',
    ]);
    expect(cuerpo.total).toBe(4);
  });

  test('un orden desconocido responde 400 con DATOS_INVALIDOS', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos?orden=alfabetico`);

    expect(respuesta.status).toBe(400);
    expect((await respuesta.json()).codigo).toBe('DATOS_INVALIDOS');
  });
});

describe('GET /colectivos/:id/proyectos?orden=', () => {
  test('acepta los mismos órdenes', async () => {
    expect(await titulos(`/colectivos/${colectivo.id}/proyectos?orden=avance`)).toEqual([
      'Biblioteca',
      'Zapatería',
      'árbol de turnos',
      'Archivo',
      'cocina comunitaria',
    ]);
    expect(await titulos(`/colectivos/${colectivo.id}/proyectos?orden=titulo&limite=2`)).toEqual([
      'árbol de turnos',
      'Archivo',
    ]);
  });
});

describe('otros listados', () => {
  test('colectivos sigue aceptando solo recientes y antiguos', async () => {
    const respuesta = await fetch(`${baseUrl}/colectivos?orden=titulo`);

    expect(respuesta.status).toBe(400);
  });
});
