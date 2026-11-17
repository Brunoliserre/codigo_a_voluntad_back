import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// ?aceptaMensajes= en GET /colaboradoras: dos aceptan mensajes internos y una no. El 400 de un
// valor inválido está con el resto en tests/http/busquedas.test.js

let servidor;
let baseUrl;

const obtener = async (ruta) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`);
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

const nicknames = (cuerpo) => cuerpo.resultados.map((c) => c.nickname).sort();

beforeAll(async () => {
  await iniciarMongo();

  await colaboradoraService.crearColaboradora({ nickname: 'ana', aceptaMensajesInternos: true });
  await colaboradoraService.crearColaboradora({ nickname: 'bea', aceptaMensajesInternos: true });
  await colaboradoraService.crearColaboradora({ nickname: 'cami', aceptaMensajesInternos: false });

  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

describe('GET /colaboradoras?aceptaMensajes=', () => {
  test('con true devuelve solo las que aceptan mensajes internos', async () => {
    const { status, cuerpo } = await obtener('/colaboradoras?aceptaMensajes=true');

    expect(status).toBe(200);
    expect(nicknames(cuerpo)).toEqual(['ana', 'bea']);
    expect(cuerpo.resultados.every((c) => c.aceptaMensajesInternos)).toBe(true);
  });

  test('con false devuelve solo las que no los aceptan', async () => {
    const { status, cuerpo } = await obtener('/colaboradoras?aceptaMensajes=false');

    expect(status).toBe(200);
    expect(nicknames(cuerpo)).toEqual(['cami']);
  });

  test('sin el parámetro devuelve todas', async () => {
    const { status, cuerpo } = await obtener('/colaboradoras');

    expect(status).toBe(200);
    expect(nicknames(cuerpo)).toEqual(['ana', 'bea', 'cami']);
    expect(cuerpo.total).toBe(3);
  });

  test('total y totalPaginas cuentan con el filtro aplicado', async () => {
    const { cuerpo } = await obtener('/colaboradoras?aceptaMensajes=true&limite=1');

    expect(cuerpo.resultados).toHaveLength(1);
    expect(cuerpo).toMatchObject({ total: 2, totalPaginas: 2 });
  });
});
