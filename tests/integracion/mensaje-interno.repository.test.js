import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as mensajesRepo from '../../src/repositories/mensaje-interno.repository.js';
import mongoose from 'mongoose';
import { MensajeInterno } from '../../src/domain/mensajeria/mensaje-interno.js';
import { IntentoDeEnvio } from '../../src/domain/mensajeria/intento-de-envio.js';
import { EstadoDeEnvio } from '../../src/domain/mensajeria/estado-de-envio.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';
import { MensajeInternoModel } from '../../src/repositories/schemas/mensaje-interno.schema.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const COLECTIVO_ID = '507f1f77-bcf8-46cd-a799-439011000000';
const PROYECTO_ID = '507f191e-810c-4197-a29d-e860ea000000';
const PERFIL_ID = '65f0a1b2-c3d4-4e5f-a607-182931000000';
const ANA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';
const LUZ_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';
const VIEJO_ID = '6ac8368e-b9e0-4b81-a2ef-cc0002000000';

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
  test('guarda un mensaje nuevo con su id de dominio', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje({ perfilId: PERFIL_ID }));

    expect(mensaje.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );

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
    expect(await mensajesRepo.findById('6ac8368e-b9e0-4b81-a2ef-ccaaaa000000')).toBeNull();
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

  describe('paginado y orden', () => {
    beforeEach(async () => {
      for (const [contenido, fecha] of [
        ['uno', '2026-01-01'],
        ['dos', '2026-02-01'],
        ['tres', '2026-03-01'],
      ]) {
        await mensajesRepo.save(nuevoMensaje({ contenido, fecha: new Date(fecha) }));
      }
      await mensajesRepo.save(nuevoMensaje({ colaboradoraId: LUZ_ID, contenido: 'de Luz' }));
    });

    const contenidos = async (opciones) =>
      (await mensajesRepo.findByColaboradoraId(ANA_ID, opciones)).map((m) => m.contenido);

    test('con limite devuelve solo esa página, del más nuevo al más viejo', async () => {
      expect(await contenidos({ pagina: 1, limite: 2 })).toEqual(['tres', 'dos']);
      expect(await contenidos({ pagina: 2, limite: 2 })).toEqual(['uno']);
      expect(await contenidos({ pagina: 3, limite: 2 })).toEqual([]);
    });

    test('con orden antiguos invierte el sentido', async () => {
      expect(await contenidos({ pagina: 1, limite: 2, orden: 'antiguos' })).toEqual(['uno', 'dos']);
    });

    test('ante la misma fecha mantiene un orden estable entre páginas', async () => {
      const fecha = new Date('2026-04-01');
      for (const contenido of ['a', 'b', 'c']) {
        await mensajesRepo.save(nuevoMensaje({ contenido, fecha }));
      }

      const primera = await contenidos({ pagina: 1, limite: 2 });
      const segunda = await contenidos({ pagina: 2, limite: 2 });

      expect([...primera, ...segunda]).toEqual(['c', 'b', 'a', 'tres']);
    });

    test('countByColaboradoraId cuenta solo los de esa colaboradora y respeta leido', async () => {
      const [primero] = await mensajesRepo.findByColaboradoraId(ANA_ID, { limite: 1 });
      primero.marcarLeido();
      await mensajesRepo.save(primero);

      expect(await mensajesRepo.countByColaboradoraId(ANA_ID)).toBe(3);
      expect(await mensajesRepo.countByColaboradoraId(ANA_ID, { leido: true })).toBe(1);
      expect(await mensajesRepo.countByColaboradoraId(ANA_ID, { leido: false })).toBe(2);
    });
  });
});

describe('intentos de envío externo', () => {
  const intento = (estado, tipoMedio = TipoMedioDeContacto.EMAIL, fecha = new Date()) =>
    new IntentoDeEnvio({ tipoMedio, estado, fecha });

  test('guarda los intentos y los recupera en orden, como IntentoDeEnvio', async () => {
    const mensaje = nuevoMensaje();
    mensaje.registrarIntento(
      intento(EstadoDeEnvio.FALLIDO, TipoMedioDeContacto.WHATSAPP, new Date('2026-05-01'))
    );
    mensaje.registrarIntento(
      intento(EstadoDeEnvio.ENVIADO, TipoMedioDeContacto.EMAIL, new Date('2026-05-02'))
    );
    await mensajesRepo.save(mensaje);

    const guardado = await mensajesRepo.findById(mensaje.id);

    expect(guardado.intentosDeEnvio).toHaveLength(2);
    expect(guardado.intentosDeEnvio[0]).toBeInstanceOf(IntentoDeEnvio);
    expect(guardado.intentosDeEnvio[0].tipoMedio).toBe(TipoMedioDeContacto.WHATSAPP);
    expect(guardado.intentosDeEnvio[0].fueExitoso()).toBe(false);
    expect(guardado.intentosDeEnvio[1].tipoMedio).toBe(TipoMedioDeContacto.EMAIL);
    expect(guardado.intentosDeEnvio[1].fueExitoso()).toBe(true);
    expect(guardado.intentosDeEnvio[1].fecha).toEqual(new Date('2026-05-02'));
  });

  test('un mensaje sin intentos se recupera con una lista vacía', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje());

    expect((await mensajesRepo.findById(mensaje.id)).intentosDeEnvio).toEqual([]);
  });

  test('sumar un intento a un mensaje existente lo actualiza sin duplicarlo', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje());

    mensaje.registrarIntento(intento(EstadoDeEnvio.ENVIADO));
    await mensajesRepo.save(mensaje);

    expect((await mensajesRepo.findById(mensaje.id)).intentosDeEnvio).toHaveLength(1);
    expect(await mensajesRepo.findByColaboradoraId(ANA_ID)).toHaveLength(1);
  });

  test('un mensaje guardado antes de existir los intentos se lee con una lista vacía', async () => {
    await mongoose.connection.collection('mensajes_internos').insertOne({
      id: VIEJO_ID,
      colectivoId: COLECTIVO_ID,
      colaboradoraId: ANA_ID,
      proyectoId: PROYECTO_ID,
      perfilId: null,
      contenido: 'Mensaje viejo',
      fecha: new Date('2026-01-01'),
      leido: false,
    });

    const viejo = await mensajesRepo.findById(VIEJO_ID);

    expect(viejo.intentosDeEnvio).toEqual([]);
  });

  test('en la base cada intento guarda solo tipoMedio, estado y fecha', async () => {
    const mensaje = nuevoMensaje();
    mensaje.registrarIntento(intento(EstadoDeEnvio.ENVIADO));
    await mensajesRepo.save(mensaje);

    const crudo = await MensajeInternoModel.findOne({ id: mensaje.id }).lean();

    expect(Object.keys(crudo.intentosDeEnvio[0]).sort()).toEqual(['estado', 'fecha', 'tipoMedio']);
  });

  test('en la base el id de dominio se guarda aparte del _id de Mongo', async () => {
    const mensaje = await mensajesRepo.save(nuevoMensaje());

    const crudo = await MensajeInternoModel.findOne({ id: mensaje.id }).lean();

    expect(crudo.id).toBe(mensaje.id);
    expect(crudo._id.toString()).not.toBe(mensaje.id);
  });
});
