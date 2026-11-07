import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import mongoose from 'mongoose';
import * as colaboradorasRepo from '../../src/repositories/colaboradora.repository.js';
// El repositorio hace populate de las habilidades: el modelo tiene que estar registrado
import '../../src/repositories/schemas/habilidad.schema.js';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';
import { MedioDeContacto } from '../../src/domain/colaboradora/medio-de-contacto.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

const nuevaColaboradora = (extra = {}) => new Colaboradora({ nickname: 'ana', ...extra });

describe('notificaciones externas', () => {
  test('guarda y recupera el consentimiento externo y el medio preferido', async () => {
    const colaboradora = await colaboradorasRepo.save(
      nuevaColaboradora({
        aceptaMensajesInternos: true,
        aceptaNotificacionesExternas: true,
        medioPreferido: TipoMedioDeContacto.WHATSAPP,
        mediosDeContacto: [
          new MedioDeContacto({ tipo: TipoMedioDeContacto.WHATSAPP, valor: '+5491123324212' }),
        ],
      })
    );

    const guardada = await colaboradorasRepo.findById(colaboradora.id);

    expect(guardada.aceptaNotificacionesExternas).toBe(true);
    expect(guardada.medioPreferido).toBe(TipoMedioDeContacto.WHATSAPP);
  });

  test('por defecto no acepta notificaciones externas y no tiene medio preferido', async () => {
    const colaboradora = await colaboradorasRepo.save(nuevaColaboradora());

    const guardada = await colaboradorasRepo.findById(colaboradora.id);

    expect(guardada.aceptaNotificacionesExternas).toBe(false);
    expect(guardada.medioPreferido).toBeNull();
  });

  test('actualizar una colaboradora existente cambia los campos sin duplicarla', async () => {
    const colaboradora = await colaboradorasRepo.save(
      nuevaColaboradora({ aceptaMensajesInternos: true })
    );

    colaboradora.cambiarPreferenciaDeNotificacionesExternas(true);
    colaboradora.cambiarMedioPreferido(TipoMedioDeContacto.SMS);
    await colaboradorasRepo.save(colaboradora);

    const guardada = await colaboradorasRepo.findById(colaboradora.id);
    expect(guardada.aceptaNotificacionesExternas).toBe(true);
    expect(guardada.medioPreferido).toBe(TipoMedioDeContacto.SMS);
    expect(await colaboradorasRepo.findAll()).toHaveLength(1);
  });

  test('se puede borrar el medio preferido', async () => {
    const colaboradora = await colaboradorasRepo.save(
      nuevaColaboradora({ medioPreferido: TipoMedioDeContacto.EMAIL })
    );

    colaboradora.cambiarMedioPreferido(null);
    await colaboradorasRepo.save(colaboradora);

    expect((await colaboradorasRepo.findById(colaboradora.id)).medioPreferido).toBeNull();
  });

  test('una colaboradora guardada antes de existir estos campos se lee con los valores por defecto', async () => {
    const id = '6ac8368e-b9e0-4b81-a2ef-cc0001000000';
    await mongoose.connection.collection('colaboradoras').insertOne({
      id,
      nickname: 'vieja',
      mediosDeContacto: [],
      pronombres: [],
      aceptaMensajesInternos: true,
      habilidadIds: [],
    });

    const vieja = await colaboradorasRepo.findById(id);

    expect(vieja.aceptaNotificacionesExternas).toBe(false);
    expect(vieja.medioPreferido).toBeNull();
    expect(vieja.aceptaMensajesInternos).toBe(true);
  });
});
