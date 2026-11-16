import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { ProyectoModel } from '../../src/repositories/schemas/proyecto.schema.js';
import { migrarBusquedaAPerfiles } from '../../src/seed/migrar-busqueda.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// La búsqueda pasó del proyecto a cada perfil: la migración copia la del proyecto a todos sus perfiles.
// Los documentos viejos se insertan directo en la colección, con los campos que ya no conoce el esquema

const HASTA = new Date('2099-12-31T23:59:59Z');

const perfilViejo = (id) => ({
  id,
  descripcion: `Perfil ${id}`,
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [],
  habilidadesOpcionalesIds: [],
  cupo: null,
});

const insertarViejo = (id, busqueda) =>
  ProyectoModel.collection.insertOne({
    id,
    titulo: `Proyecto ${id}`,
    descripcion: 'Un proyecto',
    estado: 'ACTIVO',
    colectivoId: 'colectivo',
    perfiles: [perfilViejo(`${id}-a`), perfilViejo(`${id}-b`)],
    logros: [],
    version: 0,
    ...busqueda,
  });

beforeAll(iniciarMongo);
afterAll(cerrarMongo);
beforeEach(limpiarColecciones);

describe('migrarBusquedaAPerfiles', () => {
  test('copia la búsqueda del proyecto a todos sus perfiles y la borra del proyecto', async () => {
    await insertarViejo('cerrado', { busquedaAbierta: false, busquedaHasta: HASTA });
    await insertarViejo('abierto', { busquedaAbierta: true, busquedaHasta: null });

    expect(await migrarBusquedaAPerfiles()).toBe(2);

    const cerrado = await proyectoService.obtenerProyecto('cerrado');
    expect(cerrado.perfiles.map((p) => p.busquedaAbierta)).toEqual([false, false]);
    expect(cerrado.perfiles.map((p) => p.busquedaHasta)).toEqual([HASTA, HASTA]);
    expect(cerrado.aceptaPostulaciones()).toBe(false);

    const abierto = await proyectoService.obtenerProyecto('abierto');
    expect(abierto.perfiles.map((p) => p.busquedaAbierta)).toEqual([true, true]);
    expect(abierto.aceptaPostulaciones()).toBe(true);

    const crudo = await ProyectoModel.collection.findOne({ id: 'cerrado' });
    expect(crudo).not.toHaveProperty('busquedaAbierta');
    expect(crudo).not.toHaveProperty('busquedaHasta');
  });

  test('un proyecto sin los campos viejos nace abierto', async () => {
    await insertarViejo('sin-campos', { busquedaHasta: null });

    await migrarBusquedaAPerfiles();

    const proyecto = await proyectoService.obtenerProyecto('sin-campos');
    expect(proyecto.perfiles.map((p) => p.busquedaAbierta)).toEqual([true, true]);
  });

  test('es idempotente: correrla de nuevo no toca nada', async () => {
    await insertarViejo('uno', { busquedaAbierta: false, busquedaHasta: null });
    await migrarBusquedaAPerfiles();

    expect(await migrarBusquedaAPerfiles()).toBe(0);

    const proyecto = await proyectoService.obtenerProyecto('uno');
    expect(proyecto.perfiles.map((p) => p.busquedaAbierta)).toEqual([false, false]);
  });
});
