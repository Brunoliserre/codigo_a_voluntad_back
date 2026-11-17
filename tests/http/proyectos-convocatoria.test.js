import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// ?aceptaPostulaciones=true|false en los dos listados de proyectos: el general y el de un
// colectivo. Un proyecto recibe postulaciones si alguno de sus perfiles tiene la búsqueda abierta
// y en fecha («Mixto» tiene uno cerrado y uno abierto). Los casos de la regla (fecha, estado) están
// en la integración del service

let servidor;
let baseUrl;
let colectivo;

const titulos = (cuerpo) => cuerpo.resultados.map((p) => p.titulo).sort();

beforeAll(async () => {
  await iniciarMongo();

  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  const nuevoColectivo = (nombre) =>
    colectivoService.crearColectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG' });
  colectivo = await nuevoColectivo('Almas Caritativas');
  const otro = await nuevoColectivo('Comedor Alegre');

  // La búsqueda es de cada perfil: `extras` trae la de cada uno
  const proyecto = (titulo, colectivoId, ...extras) =>
    proyectoService.crearProyecto({
      titulo,
      descripcion: 'Un proyecto',
      colectivoId,
      perfiles: extras.map((extra) => ({
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [react.id],
        ...extra,
      })),
    });

  await proyecto('Abierto', colectivo.id, {});
  await proyecto('Cerrado', colectivo.id, { busquedaAbierta: false });
  await proyecto('Vencido', colectivo.id, { busquedaHasta: new Date('2020-01-01T00:00:00Z') });
  await proyecto('Mixto', colectivo.id, { busquedaAbierta: false }, {});
  await proyecto('Ajeno abierto', otro.id, {});

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

describe('filtro aceptaPostulaciones', () => {
  test('GET /proyectos?aceptaPostulaciones=true devuelve los que reciben postulaciones', async () => {
    const respuesta = await fetch(`${baseUrl}/proyectos?aceptaPostulaciones=true`);

    expect(respuesta.status).toBe(200);
    const cuerpo = await respuesta.json();
    expect(titulos(cuerpo)).toEqual(['Abierto', 'Ajeno abierto', 'Mixto']);
    expect(cuerpo.total).toBe(3);
    cuerpo.resultados.forEach((p) => expect(p.aceptaPostulaciones).toBe(true));
  });

  test('GET /proyectos?aceptaPostulaciones=false devuelve el resto', async () => {
    const cuerpo = await (await fetch(`${baseUrl}/proyectos?aceptaPostulaciones=false`)).json();

    expect(titulos(cuerpo)).toEqual(['Cerrado', 'Vencido']);
    cuerpo.resultados.forEach((p) => expect(p.aceptaPostulaciones).toBe(false));
  });

  test('también filtra los proyectos de un colectivo', async () => {
    const respuesta = await fetch(
      `${baseUrl}/colectivos/${colectivo.id}/proyectos?aceptaPostulaciones=true`
    );

    expect(respuesta.status).toBe(200);
    const cuerpo = await respuesta.json();
    expect(titulos(cuerpo)).toEqual(['Abierto', 'Mixto']);
    expect(cuerpo.total).toBe(2);
  });

  test('un valor que no es true ni false responde 400', async () => {
    const respuesta = await fetch(
      `${baseUrl}/colectivos/${colectivo.id}/proyectos?aceptaPostulaciones=si`
    );

    expect(respuesta.status).toBe(400);
  });
});
