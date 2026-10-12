import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as mensajesRepo from '../../src/repositories/mensaje-interno.repository.js';
import { MensajeInterno } from '../../src/domain/mensajeria/mensaje-interno.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const COLECTIVO_ID = '507f1f77bcf86cd799439011';
const PROYECTO_ID = '507f191e810c19729de860ea';
const PERFIL_ID = '65f0a1b2c3d4e5f607182931';
const ANA_ID = '65f0a1b2c3d4e5f607182930';
const LUZ_ID = '6ac8368eb9e0b812efccffff';

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

const nuevoMensaje = (extra = {}) =>
  new MensajeInterno({
    colectivoId: COLECTIVO_ID,
    colaboradoraId: ANA_ID,
    proyectoId: PROYECTO_ID,
    contenido: 'Hola, ¿te sumás?',
    ...extra,
  });

describe('save', () => {
  test('guarda un mensaje nuevo y le asigna el id de Mongo', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje({ perfilId: PERFIL_ID }));

    expect(mensaje.id).toMatch(/^[0-9a-f]{24}$/);

    const guardado = await mensajesRepo.findById(mensaje.id);
    expect(guardado.colectivoId).toBe(COLECTIVO_ID);
    expect(guardado.colaboradoraId).toBe(ANA_ID);
    expect(guardado.proyectoId).toBe(PROYECTO_ID);
    expect(guardado.perfilId).toBe(PERFIL_ID);
    expect(guardado.contenido).toBe('Hola, ¿te sumás?');
    expect(guardado.leido).toBe(false);
  });

  test('guarda perfilId como null cuando el mensaje no apunta a un perfil', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje());

    expect((await mensajesRepo.findById(mensaje.id)).perfilId).toBeNull();
  });

  test('actualiza un mensaje existente sin duplicarlo', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje());

    mensaje.marcarLeido();
    await mensajesRepo.save(mensaje);

    expect((await mensajesRepo.findById(mensaje.id)).leido).toBe(true);
    expect(await mensajesRepo.findByColaboradoraId(ANA_ID)).toHaveLength(1);
  });
});

describe('findById', () => {
  test('devuelve null si no existe', async () => {
    expect(await mensajesRepo.findById('6ac8368eb9e0b812efccaaaa')).toBeNull();
  });
});

describe('findByColaboradoraId', () => {
  test('devuelve solo los mensajes de esa colaboradora, del más nuevo al más viejo', async () => {
    await mensajesRepo.save(nuevoMensaje({ contenido: 'viejo', fecha: new Date('2026-01-01') }));
    await mensajesRepo.save(nuevoMensaje({ contenido: 'nuevo', fecha: new Date('2026-03-01') }));
    await mensajesRepo.save(nuevoMensaje({ colaboradoraId: LUZ_ID, contenido: 'de Luz' }));

    const mensajes = await mensajesRepo.findByColaboradoraId(ANA_ID);

    expect(mensajes.map((m) => m.contenido)).toEqual(['nuevo', 'viejo']);
  });

  test('filtra por leído', async () => {
    const leido = await mensajesRepo.save(nuevoMensaje({ contenido: 'leído' }));
    leido.marcarLeido();
    await mensajesRepo.save(leido);
    await mensajesRepo.save(nuevoMensaje({ contenido: 'pendiente' }));

    const sinLeer = await mensajesRepo.findByColaboradoraId(ANA_ID, { leido: false });
    const leidos = await mensajesRepo.findByColaboradoraId(ANA_ID, { leido: true });

    expect(sinLeer.map((m) => m.contenido)).toEqual(['pendiente']);
    expect(leidos.map((m) => m.contenido)).toEqual(['leído']);
  });

  test('devuelve lista vacía si no tiene mensajes', async () => {
    expect(await mensajesRepo.findByColaboradoraId(ANA_ID)).toEqual([]);
  });
});
