import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// Un 201 Created informa en Location dónde vive el recurso creado. Solo se manda donde ese recurso
// tiene un GET propio, así que cada Location se sigue con un GET para comprobar que existe.

let servidor;
let baseUrl;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const crear = (ruta, body) =>
  fetch(`${baseUrl}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const verificarLocation = async (respuesta, esperada) => {
  expect(respuesta.status).toBe(201);
  const location = respuesta.headers.get('location');
  expect(location).toBe(esperada);
  expect((await fetch(`${baseUrl}${location}`)).status).toBe(200);
};

describe('header Location en los POST que crean un recurso', () => {
  test('cada recurso con GET propio informa su URL', async () => {
    let respuesta = await crear('/habilidades', { titulo: 'Testing E2E', descripcion: 'Cypress' });
    const habilidad = await respuesta.clone().json();
    await verificarLocation(respuesta, `/habilidades/${habilidad.id}`);

    respuesta = await crear('/colectivos', {
      nombre: 'Comedor Alegre',
      descripcion: 'Comedor infantil',
      tipoColectivo: 'ONG',
    });
    const colectivo = await respuesta.clone().json();
    await verificarLocation(respuesta, `/colectivos/${colectivo.id}`);

    respuesta = await crear('/proyectos', {
      titulo: 'Sitio web',
      descripcion: 'Una web institucional',
      colectivoId: colectivo.id,
      perfiles: [
        {
          descripcion: 'Tester',
          compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 5 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [habilidad.id],
        },
      ],
    });
    const proyecto = await respuesta.clone().json();
    await verificarLocation(respuesta, `/proyectos/${proyecto.id}`);

    respuesta = await crear(`/proyectos/${proyecto.id}/perfiles`, {
      descripcion: 'Analista',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 3 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [habilidad.id],
    });
    const perfil = await respuesta.clone().json();
    await verificarLocation(respuesta, `/proyectos/${proyecto.id}/perfiles/${perfil.id}`);

    respuesta = await crear('/colaboradoras', {
      nickname: 'superDev',
      habilidadIds: [habilidad.id],
      aceptaMensajesInternos: true,
    });
    const colaboradora = await respuesta.clone().json();
    await verificarLocation(respuesta, `/colaboradoras/${colaboradora.id}`);

    respuesta = await crear('/colaboraciones', {
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
    });
    const colaboracion = await respuesta.clone().json();
    await verificarLocation(respuesta, `/colaboraciones/${colaboracion.id}`);

    // Sin GET propio: se responde 201 pero no hay a dónde apuntar
    respuesta = await crear(`/proyectos/${proyecto.id}/logros`, {
      descripcion: 'Primer hito',
      porcentajeConcrecion: 10,
    });
    expect(respuesta.status).toBe(201);
    expect(respuesta.headers.get('location')).toBeNull();

    respuesta = await crear(`/colaboradoras/${colaboradora.id}/mensajes`, {
      proyectoId: proyecto.id,
      contenido: 'Hola, ¿te interesa sumarte?',
    });
    expect(respuesta.status).toBe(201);
    expect(respuesta.headers.get('location')).toBeNull();
  });
});
