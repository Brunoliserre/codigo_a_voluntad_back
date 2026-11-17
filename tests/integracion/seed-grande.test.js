import { afterAll, beforeAll, describe, expect, jest, test } from '@jest/globals';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// Los colectivos con localidad necesitan el snapshot de Geo: se simula con unas pocas localidades
// de tres provincias; La Floresta (1401401002) es la localidad de Comedor Alegre (seed inicial)
const LOCALIDADES = [
  ['1401401002', 'La Floresta', '14', 'Córdoba'],
  ['1401401003', 'Alta Córdoba', '14', 'Córdoba'],
  ['0602801001', 'Bahía Blanca', '06', 'Buenos Aires'],
  ['0644101002', 'Mar del Plata', '06', 'Buenos Aires'],
  ['5000701001', 'Mendoza', '50', 'Mendoza'],
].map(([id, nombre, provinciaId, provinciaNombre]) => ({
  id,
  nombre,
  provincia: { id: provinciaId, nombre: provinciaNombre },
}));

jest.unstable_mockModule('../../src/services/ubicaciones.service.js', () => ({
  resolverUbicacion: jest.fn(),
  completarUbicacion: jest.fn((ubicacion) => ubicacion),
}));

const ubicacionesService = await import('../../src/services/ubicaciones.service.js');
const { Ubicacion } = await import('../../src/domain/colectivo/ubicacion.js');
const { seedGrande, emailDeColectivo, emailDeColaboradora } =
  await import('../../src/seed/grande/index.js');
const { crearAzar } = await import('../../src/seed/grande/azar.js');
const { PASSWORD_DEMO } = await import('../../src/seed/usuario.seed.js');
const authService = await import('../../src/services/auth.service.js');
const proyectoService = await import('../../src/services/proyecto.service.js');
const { ColectivoModel } = await import('../../src/repositories/schemas/colectivo.schema.js');
const { ProyectoModel } = await import('../../src/repositories/schemas/proyecto.schema.js');
const { ColaboracionModel } = await import('../../src/repositories/schemas/colaboracion.schema.js');
const { ColaboradoraModel } = await import('../../src/repositories/schemas/colaboradora.schema.js');
const { MensajeInternoModel } =
  await import('../../src/repositories/schemas/mensaje-interno.schema.js');

const VOLUMEN_CHICO = {
  colectivosConLocalidad: 5,
  colectivosNacionales: 2,
  colaboradoras: 30,
  proyectosPorColectivo: [2, 3],
  postulacionesPorPerfil: [2, 4],
  mensajes: 15,
};

const porId = new Map(LOCALIDADES.map((l) => [l.id, l]));
const ubicacionDe = (id) => {
  const l = porId.get(id);
  return new Ubicacion({
    provinciaId: l.provincia.id,
    provinciaNombre: l.provincia.nombre,
    municipioId: null,
    municipioNombre: null,
    localidadId: l.id,
    localidadNombre: l.nombre,
  });
};

const cargar = () => seedGrande({ localidades: LOCALIDADES, volumen: VOLUMEN_CHICO });

// Lo que tiene que repetirse entre corridas con la misma semilla (sin ids ni fechas)
const huella = async () => ({
  colectivos: (await ColectivoModel.find().sort({ _id: 1 }).lean()).map((c) => [
    c.nombre,
    c.ubicacion?.localidadId ?? null,
  ]),
  proyectos: (await ProyectoModel.find().sort({ _id: 1 }).lean()).map((p) => [
    p.titulo,
    p.estado,
    p.perfiles.length,
  ]),
  postulaciones: (await ColaboracionModel.find().sort({ _id: 1 }).lean()).map((c) => c.estado),
  colaboradoras: (await ColaboradoraModel.find().sort({ _id: 1 }).lean()).map((c) => [
    c.nickname ?? `${c.nombre} ${c.apellido}`,
    c.habilidadIds.length,
    c.aceptaMensajesInternos,
  ]),
  mensajes: (await MensajeInternoModel.find().sort({ _id: 1 }).lean()).map((m) => [
    m.contenido,
    m.leido,
  ]),
});

let resumen;
let primeraHuella;

beforeAll(async () => {
  // El notificador simulado anuncia cada réplica externa por consola: acá sobra
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await iniciarMongo();
  ubicacionesService.resolverUbicacion.mockImplementation(ubicacionDe);
  resumen = await cargar();
  primeraHuella = await huella();
}, 120_000);

afterAll(cerrarMongo);

describe('crearAzar', () => {
  test('con la misma semilla da la misma secuencia', () => {
    const a = crearAzar(7);
    const b = crearAzar(7);
    expect(Array.from({ length: 5 }, a.siguiente)).toEqual(Array.from({ length: 5 }, b.siguiente));
  });

  test('entero queda dentro del rango, con los extremos incluidos', () => {
    const azar = crearAzar(1);
    const tiradas = Array.from({ length: 200 }, () => azar.entero(1, 3));
    expect(new Set(tiradas)).toEqual(new Set([1, 2, 3]));
  });
});

describe('seed grande', () => {
  test('suma el volumen al seed inicial', () => {
    // 2 colectivos del seed inicial + 5 con localidad + 2 nacionales
    expect(resumen.colectivos).toBe(9);
    expect(resumen.colectivosNacionales).toBe(3); // Almas Caritativas ya era nacional
    expect(resumen.colaboradoras).toBe(5 + 30);
    // 9 cuentas del seed inicial + una por colectivo y por colaboradora nuevos
    expect(resumen.usuarios).toBe(9 + 7 + 30);
    expect(resumen.mensajes).toBe(3 + 15);
  });

  test('cada provincia del snapshot tiene al menos un colectivo', async () => {
    const provincias = await ColectivoModel.distinct('ubicacion.provinciaId');
    expect(provincias.sort()).toEqual(['06', '14', '50']);
  });

  test('hay proyectos en todos los estados', () => {
    expect(Object.keys(resumen.proyectos).sort()).toEqual([
      'ACTIVO',
      'CANCELADO',
      'FINALIZADO',
      'PAUSADO',
    ]);
  });

  test('hay postulaciones en todos los estados', () => {
    expect(Object.keys(resumen.postulaciones).sort()).toEqual([
      'ACEPTADA',
      'CANCELADA',
      'FINALIZADA',
      'PENDIENTE',
      'RECHAZADA',
    ]);
  });

  test('ningún perfil con cupo tiene más aceptadas que su cupo', async () => {
    const aceptadas = await ColaboracionModel.aggregate([
      { $match: { estado: 'ACEPTADA' } },
      { $group: { _id: '$perfilId', cantidad: { $sum: 1 } } },
    ]);
    const cupos = new Map(
      (await ProyectoModel.find().lean()).flatMap((p) => p.perfiles.map((f) => [f.id, f.cupo]))
    );
    for (const { _id, cantidad } of aceptadas) {
      const cupo = cupos.get(_id);
      if (cupo !== null && cupo !== undefined) expect(cantidad).toBeLessThanOrEqual(cupo);
    }
  });

  test('los proyectos finalizados o cancelados no tienen postulaciones en pie', async () => {
    const cerrados = (
      await ProyectoModel.find({ estado: { $in: ['FINALIZADO', 'CANCELADO'] } }).lean()
    ).map((p) => p.id);
    const enPie = await ColaboracionModel.countDocuments({
      proyectoId: { $in: cerrados },
      estado: { $in: ['PENDIENTE', 'ACEPTADA'] },
    });
    expect(enPie).toBe(0);
  });

  test('los proyectos de una provincia incluyen los de alcance nacional', async () => {
    const nacionales = (await ColectivoModel.find({ ubicacion: null }).lean()).map((c) => c.id);
    const deNacionales = await ProyectoModel.countDocuments({ colectivoId: { $in: nacionales } });
    const mendoza = (await ColectivoModel.find({ 'ubicacion.provinciaId': '50' }).lean()).map(
      (c) => c.id
    );
    const deMendoza = await ProyectoModel.countDocuments({ colectivoId: { $in: mendoza } });

    const { total } = await proyectoService.listarProyectos({ provincia: '50', limite: 1 });
    expect(total).toBe(deNacionales + deMendoza);
  });

  test('alcanza para paginar el listado de proyectos', async () => {
    const { total, resultados } = await proyectoService.listarProyectos({ limite: 10 });
    expect(resultados).toHaveLength(10);
    expect(total).toBeGreaterThan(10);
  });

  test('hay mensajes leídos y sin leer', async () => {
    expect(await MensajeInternoModel.countDocuments({ leido: true })).toBeGreaterThan(0);
    expect(await MensajeInternoModel.countDocuments({ leido: false })).toBeGreaterThan(0);
  });

  test.each([
    ['un colectivo', emailDeColectivo(1), 'COLECTIVO'],
    ['una colaboradora', emailDeColaboradora(1), 'COLABORADORA'],
    ['el admin del seed inicial', 'admin@codigoavoluntad.org', 'ADMIN'],
  ])('%s entra con la contraseña de demo', async (_, email, rol) => {
    const usuario = await authService.login({ email, password: PASSWORD_DEMO });
    expect(usuario.rol).toBe(rol);
  });

  test('con la misma semilla carga lo mismo', async () => {
    await limpiarColecciones();
    await cargar();
    expect(await huella()).toEqual(primeraHuella);
  }, 120_000);
});
