import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// ?q= de punta a punta en los listados. Los casos del patrón (acentos, escape) están en
// tests/repositories/texto.test.js y los de cada campo en la integración de los services

let servidor;
let baseUrl;
let comedor;

const obtener = async (ruta) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`);
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

beforeAll(async () => {
  await iniciarMongo();

  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  const nuevoColectivo = (nombre) =>
    colectivoService.crearColectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG' });
  comedor = await nuevoColectivo('Comedor Alegre');
  const asamblea = await nuevoColectivo('Asamblea de Córdoba');

  const proyecto = (titulo, colectivoId) =>
    proyectoService.crearProyecto({
      titulo,
      descripcion: 'Un proyecto',
      colectivoId,
      perfiles: [
        {
          descripcion: 'Frontend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [react.id],
        },
      ],
    });
  await proyecto('Sitio web del comedor', comedor.id);
  await proyecto('Turnos del comedor', comedor.id);
  await proyecto('Sitio web de la asamblea', asamblea.id);

  await colaboradoraService.crearColaboradora({ nickname: 'devReact' });
  await colaboradoraService.crearColaboradora({ nombre: 'Ana', apellido: 'Muñoz' });

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

describe('búsqueda por texto con ?q=', () => {
  test('GET /proyectos?q= busca en el título, paginado', async () => {
    const { status, cuerpo } = await obtener('/proyectos?q=sitio%20web');

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((p) => p.titulo).sort()).toEqual([
      'Sitio web de la asamblea',
      'Sitio web del comedor',
    ]);
    expect(cuerpo.total).toBe(2);
  });

  test('GET /colectivos/:id/proyectos?q= busca solo entre los del colectivo', async () => {
    const { status, cuerpo } = await obtener(`/colectivos/${comedor.id}/proyectos?q=web`);

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((p) => p.titulo)).toEqual(['Sitio web del comedor']);
  });

  test('GET /colaboradoras?q= busca sin distinguir acentos', async () => {
    const { status, cuerpo } = await obtener('/colaboradoras?q=munoz');

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((c) => c.nombreVisible)).toEqual(['Ana Muñoz']);
  });

  test('GET /colectivos?q= busca en el nombre y devuelve una página', async () => {
    const { status, cuerpo } = await obtener(`/colectivos?q=${encodeURIComponent('CÓRDOBA')}`);

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((c) => c.nombre)).toEqual(['Asamblea de Córdoba']);
    expect(cuerpo.total).toBe(1);
  });

  test('GET /colectivos sin q sigue devolviendo todos', async () => {
    const { cuerpo } = await obtener('/colectivos');

    expect(cuerpo.resultados).toHaveLength(2);
    expect(cuerpo.total).toBe(2);
  });
});
