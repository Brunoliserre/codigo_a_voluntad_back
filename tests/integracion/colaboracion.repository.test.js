import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboracionesRepo from '../../src/repositories/colaboracion.repository.js';
import { ColaboracionModel } from '../../src/repositories/schemas/colaboracion.schema.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';
import {
  EstadoColaboracion,
  OrigenBaja,
} from '../../src/domain/colaboracion/estado-colaboracion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

let proyecto;
let colaboradora;

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();

  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  const colectivo = await colectivoService.crearColectivo({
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
        descripcion: 'Desarrollo del frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [react.id],
      },
    ],
  });
  colaboradora = await colaboradoraService.crearColaboradora({
    nickname: 'superDev123',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'superdev@mail.com' }],
    habilidadIds: [react.id],
  });
});

const nuevaColaboracion = () =>
  new Colaboracion({ proyecto, perfil: proyecto.perfiles[0], colaboradora });

describe('estado de la colaboración', () => {
  test('una postulación nueva se guarda pendiente y sin inicio', async () => {
    const colaboracion = await colaboracionesRepo.save(nuevaColaboracion());

    const guardada = await colaboracionesRepo.findById(colaboracion.id);

    expect(guardada.estado).toBe(EstadoColaboracion.PENDIENTE);
    expect(guardada.fechaPostulacion).toEqual(colaboracion.fechaPostulacion);
    expect(guardada.fechaInicio).toBeNull();
    expect(guardada.fechaFin).toBeNull();
  });

  test('guarda la aceptación', async () => {
    const colaboracion = nuevaColaboracion();
    await colaboracionesRepo.save(colaboracion);
    colaboracion.aceptar(new Date('2026-11-10'));
    await colaboracionesRepo.save(colaboracion);

    const guardada = await colaboracionesRepo.findById(colaboracion.id);

    expect(guardada.estado).toBe(EstadoColaboracion.ACEPTADA);
    expect(guardada.fechaInicio).toEqual(new Date('2026-11-10'));
  });

  test('guarda la baja con quién la dio y el motivo', async () => {
    const colaboracion = nuevaColaboracion();
    colaboracion.aceptar(new Date('2026-11-10'));
    colaboracion.finalizar({
      origen: OrigenBaja.COLECTIVO,
      motivo: 'Ya no necesitamos el perfil',
      fecha: new Date('2026-12-01'),
    });
    await colaboracionesRepo.save(colaboracion);

    const guardada = await colaboracionesRepo.findById(colaboracion.id);

    expect(guardada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(guardada.bajaPor).toBe(OrigenBaja.COLECTIVO);
    expect(guardada.motivoBaja).toBe('Ya no necesitamos el perfil');
    expect(guardada.fechaFin).toEqual(new Date('2026-12-01'));
    expect(guardada.fechaInicio).toEqual(new Date('2026-11-10'));
  });

  test('una colaboración guardada antes de las postulaciones se lee como aceptada', async () => {
    const inicio = new Date('2026-03-01');
    await ColaboracionModel.collection.insertOne({
      id: '6ac8368e-b9e0-4b81-a2ef-ccffff000001',
      proyectoId: proyecto.id,
      perfilId: proyecto.perfiles[0].id,
      colaboradoraId: colaboradora.id,
      fechaInicio: inicio,
      anonima: false,
    });

    const guardada = await colaboracionesRepo.findById('6ac8368e-b9e0-4b81-a2ef-ccffff000001');

    expect(guardada.estado).toBe(EstadoColaboracion.ACEPTADA);
    expect(guardada.fechaPostulacion).toEqual(inicio);
    expect(guardada.fechaInicio).toEqual(inicio);
    expect(guardada.fechaFin).toBeNull();
  });
});
