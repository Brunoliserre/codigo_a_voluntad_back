import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../../src/errors/ReferenciaInexistenteError.js';
import { ProyectoFinalizadoError } from '../../src/errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../../src/errors/HabilidadIncompatibleError.js';
import { BusquedaCerradaError } from '../../src/errors/BusquedaCerradaError.js';
import { PostulacionNoPermitidaError } from '../../src/errors/PostulacionNoPermitidaError.js';
import { CupoCompletoError } from '../../src/errors/CupoCompletoError.js';
import { EstadoColaboracionInvalidoError } from '../../src/errors/EstadoColaboracionInvalidoError.js';
import * as colaboracionesRepo from '../../src/repositories/colaboracion.repository.js';
import { EstadoColaboracion } from '../../src/domain/colaboracion/estado-colaboracion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

let react;
let python;
let proyecto;
let perfil;
let colaboradora;

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();

  react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });

  python = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Python',
    descripcion: 'Python',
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
        habilidadesOpcionalesIds: [],
      },
    ],
  });

  perfil = proyecto.perfiles[0];

  colaboradora = await colaboradoraService.crearColaboradora({
    nickname: 'superDev123',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'superdev@mail.com' }],
    habilidadIds: [react.id],
  });
});

const crearPythonista = () =>
  colaboradoraService.crearColaboradora({
    nickname: 'pythonista',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'pythonista@mail.com' }],
    habilidadIds: [python.id],
  });

const anotarColaboradora = (extra = {}) =>
  colaboracionService.crearColaboracion({
    proyectoId: proyecto.id,
    perfilId: perfil.id,
    colaboradoraId: colaboradora.id,
    ...extra,
  });

describe('crearColaboracion', () => {
  test('anota a la colaboradora cuando cubre el perfil', async () => {
    const colaboracion = await anotarColaboradora();

    expect(colaboracion.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(colaboracion.proyecto.id).toBe(proyecto.id);
    expect(colaboracion.perfil.id).toBe(perfil.id);
    expect(colaboracion.colaboradora.id).toBe(colaboradora.id);
    expect(colaboracion.fechaInicio).toBeInstanceOf(Date);
    expect(colaboracion.anonima).toBe(false);
  });

  test('registra la colaboración en el proyecto y en la colaboradora', async () => {
    const colaboracion = await anotarColaboradora();

    const delProyecto = await colaboracionService.listarPorProyecto(proyecto.id);
    const deLaColaboradora = await colaboracionService.listarPorColaboradora(colaboradora.id);

    expect(delProyecto.map((c) => c.id)).toEqual([colaboracion.id]);
    expect(deLaColaboradora.map((c) => c.id)).toEqual([colaboracion.id]);
  });

  test('permite anotarse de forma anónima', async () => {
    expect((await anotarColaboradora({ anonima: true })).anonima).toBe(true);
  });

  test('no permite anotarse si no cubre el perfil', async () => {
    const otraColaboradora = await crearPythonista();

    await expect(anotarColaboradora({ colaboradoraId: otraColaboradora.id })).rejects.toThrow(
      HabilidadIncompatibleError
    );
  });

  test('no permite anotarse a un proyecto finalizado', async () => {
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(anotarColaboradora()).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('un proyecto finalizado se informa antes que una habilidad incompatible', async () => {
    const otraColaboradora = await crearPythonista();
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(anotarColaboradora({ colaboradoraId: otraColaboradora.id })).rejects.toThrow(
      ProyectoFinalizadoError
    );
  });

  test('falla si el perfil no pertenece al proyecto', async () => {
    await expect(anotarColaboradora({ perfilId: ID_INEXISTENTE })).rejects.toThrow(
      ReferenciaInexistenteError
    );
  });

  test('falla si el proyecto no existe', async () => {
    await expect(anotarColaboradora({ proyectoId: ID_INEXISTENTE })).rejects.toThrow(
      ReferenciaInexistenteError
    );
  });

  test('falla si la colaboradora no existe', async () => {
    await expect(anotarColaboradora({ colaboradoraId: ID_INEXISTENTE })).rejects.toThrow(
      ReferenciaInexistenteError
    );
  });

  test('si no existen ni el proyecto ni la colaboradora, informa primero el proyecto', async () => {
    await expect(
      anotarColaboradora({ proyectoId: ID_INEXISTENTE, colaboradoraId: ID_INEXISTENTE })
    ).rejects.toThrow('No existe el proyecto');
  });
});

describe('obtenerColaboracion', () => {
  test('devuelve la colaboración creada', async () => {
    const creada = await anotarColaboradora();

    expect((await colaboracionService.obtenerColaboracion(creada.id)).id).toBe(creada.id);
  });

  test('lanza NotFoundError si no existe', async () => {
    await expect(colaboracionService.obtenerColaboracion(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('obtenerContacto', () => {
  test('devuelve los medios de contacto de la colaboradora', async () => {
    const colaboracion = await anotarColaboradora();

    const medios = await colaboracionService.obtenerContacto(colaboracion.id);

    expect(medios).toHaveLength(1);
    expect(medios[0].valor).toBe('superdev@mail.com');
  });

  test('lanza NotFoundError si la colaboración no existe', async () => {
    await expect(colaboracionService.obtenerContacto(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('postular', () => {
  const postularse = (extra = {}) =>
    colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
      ...extra,
    });

  // Resuelve la postulación como lo haría el colectivo y la vuelve a guardar
  const resolver = async (colaboracion, accion) => {
    const guardada = await colaboracionService.obtenerColaboracion(colaboracion.id);
    guardada[accion]();
    await colaboracionesRepo.save(guardada);
  };

  test('guarda la postulación pendiente y la recupera con su estado', async () => {
    const creada = await postularse();

    const guardada = await colaboracionService.obtenerColaboracion(creada.id);

    expect(guardada.estado).toBe(EstadoColaboracion.PENDIENTE);
    expect(guardada.fechaInicio).toBeNull();
    expect(guardada.colaboradora.id).toBe(colaboradora.id);
    expect(guardada.perfil.id).toBe(perfil.id);
  });

  test('no permite postularse dos veces al mismo perfil', async () => {
    await postularse();

    await expect(postularse()).rejects.toThrow(PostulacionNoPermitidaError);

    expect(await colaboracionService.listarPorProyecto(proyecto.id)).toHaveLength(1);
  });

  test('no permite volver a postularse después de un rechazo', async () => {
    await resolver(await postularse(), 'rechazar');

    await expect(postularse()).rejects.toThrow(PostulacionNoPermitidaError);
  });

  test('permite volver a postularse después de cancelar', async () => {
    await resolver(await postularse(), 'cancelar');

    const nueva = await postularse();

    expect(nueva.estado).toBe(EstadoColaboracion.PENDIENTE);
    expect(await colaboracionService.listarPorProyecto(proyecto.id)).toHaveLength(2);
  });

  test('no permite postularse con la búsqueda cerrada', async () => {
    proyecto.cerrarBusqueda();
    await proyectoService.guardar(proyecto);

    await expect(postularse()).rejects.toThrow(BusquedaCerradaError);
  });

  test('no permite postularse si no cubre el perfil', async () => {
    const otraColaboradora = await crearPythonista();

    await expect(postularse({ colaboradoraId: otraColaboradora.id })).rejects.toThrow(
      HabilidadIncompatibleError
    );
  });

  test('no permite postularse a un proyecto finalizado', async () => {
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(postularse()).rejects.toThrow(ProyectoFinalizadoError);
  });
});

describe('aceptar, rechazar y cancelar', () => {
  const nuevaColaboradora = (nickname) =>
    colaboradoraService.crearColaboradora({
      nickname,
      mediosDeContacto: [{ tipo: 'EMAIL', valor: `${nickname}@mail.com` }],
      habilidadIds: [react.id],
    });

  const postular = (c) =>
    colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: c.id,
    });

  const conCupo = async (cupo) => {
    perfil.cambiarCupo(cupo);
    await proyectoService.guardar(proyecto);
  };

  const estadoDe = async (c) => (await colaboracionService.obtenerColaboracion(c.id)).estado;

  test('aceptar pasa la postulación a aceptada con fecha de inicio', async () => {
    const postulacion = await postular(colaboradora);

    await colaboracionService.aceptar(postulacion.id);

    const guardada = await colaboracionService.obtenerColaboracion(postulacion.id);
    expect(guardada.estado).toBe(EstadoColaboracion.ACEPTADA);
    expect(guardada.fechaInicio).toBeInstanceOf(Date);
  });

  test('no acepta más allá del cupo del perfil', async () => {
    await conCupo(1);
    const otra = await nuevaColaboradora('otra');
    const primera = await postular(colaboradora);
    const segunda = await postular(otra);

    await colaboracionService.aceptar(primera.id);

    await expect(colaboracionService.aceptar(segunda.id)).rejects.toThrow(CupoCompletoError);
    expect(await estadoDe(segunda)).toBe(EstadoColaboracion.PENDIENTE);
  });

  test('con aceptaciones simultáneas nunca supera el cupo', async () => {
    await conCupo(1);
    const otra = await nuevaColaboradora('otra');
    const primera = await postular(colaboradora);
    const segunda = await postular(otra);

    await Promise.allSettled([
      colaboracionService.aceptar(primera.id),
      colaboracionService.aceptar(segunda.id),
    ]);

    const estados = [await estadoDe(primera), await estadoDe(segunda)];
    expect(estados.filter((e) => e === EstadoColaboracion.ACEPTADA).length).toBeLessThanOrEqual(1);
  });

  test('rechazar deja la postulación rechazada', async () => {
    const postulacion = await postular(colaboradora);

    await colaboracionService.rechazar(postulacion.id);

    expect(await estadoDe(postulacion)).toBe(EstadoColaboracion.RECHAZADA);
  });

  test('cancelar deja la postulación cancelada', async () => {
    const postulacion = await postular(colaboradora);

    await colaboracionService.cancelar(postulacion.id);

    expect(await estadoDe(postulacion)).toBe(EstadoColaboracion.CANCELADA);
  });

  test('solo se resuelven postulaciones pendientes', async () => {
    const postulacion = await postular(colaboradora);
    await colaboracionService.aceptar(postulacion.id);

    await expect(colaboracionService.rechazar(postulacion.id)).rejects.toThrow(
      EstadoColaboracionInvalidoError
    );
    await expect(colaboracionService.aceptar(postulacion.id)).rejects.toThrow(
      EstadoColaboracionInvalidoError
    );
  });

  test('no se resuelven postulaciones de un proyecto finalizado', async () => {
    const postulacion = await postular(colaboradora);
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(colaboracionService.aceptar(postulacion.id)).rejects.toThrow(
      ProyectoFinalizadoError
    );
  });

  test('falla con NotFoundError si la postulación no existe', async () => {
    await expect(colaboracionService.aceptar(ID_INEXISTENTE)).rejects.toThrow(NotFoundError);
  });
});

describe('desanotar', () => {
  const postularse = () =>
    colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
    });

  const desanotar = (extra = {}) =>
    colaboracionService.desanotar({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
      origen: 'COLABORADORA',
      ...extra,
    });

  test('finaliza la aceptada, libera el cupo y persiste origen y motivo', async () => {
    perfil.cambiarCupo(1);
    await proyectoService.guardar(proyecto);
    const postulacion = await postularse();
    await colaboracionService.aceptar(postulacion.id);

    await desanotar({ origen: 'COLECTIVO', motivo: 'Dejó de responder' });

    const guardada = await colaboracionService.obtenerColaboracion(postulacion.id);
    expect(guardada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(guardada.bajaPor).toBe('COLECTIVO');
    expect(guardada.motivoBaja).toBe('Dejó de responder');
    expect(guardada.daAccesoAlContacto()).toBe(false);
    expect(await colaboracionesRepo.contarAceptadasPorPerfil(proyecto.id, perfil.id)).toBe(0);
  });

  test('cancela las pendientes de la persona', async () => {
    const postulacion = await postularse();

    await desanotar();

    expect((await colaboracionService.obtenerColaboracion(postulacion.id)).estado).toBe(
      EstadoColaboracion.CANCELADA
    );
  });

  test('después de la baja de una aceptada no puede volver a postularse', async () => {
    await colaboracionService.aceptar((await postularse()).id);
    await desanotar();

    await expect(postularse()).rejects.toThrow(PostulacionNoPermitidaError);
  });

  test('no toca las colaboraciones de otras personas', async () => {
    const otra = await colaboradoraService.crearColaboradora({
      nickname: 'otra',
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'otra@mail.com' }],
      habilidadIds: [react.id],
    });
    const deOtra = await colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: otra.id,
    });
    await postularse();

    await desanotar();

    expect((await colaboracionService.obtenerColaboracion(deOtra.id)).estado).toBe(
      EstadoColaboracion.PENDIENTE
    );
  });

  test('sin colaboraciones activas falla con NotFoundError', async () => {
    await expect(desanotar()).rejects.toThrow(NotFoundError);
  });
});

describe('listarColaboraciones', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await colaboracionService.listarColaboraciones()).toEqual([]);
  });

  test('devuelve las colaboraciones creadas', async () => {
    const creada = await anotarColaboradora();

    const colaboraciones = await colaboracionService.listarColaboraciones();

    expect(colaboraciones.map((c) => c.id)).toEqual([creada.id]);
  });
});
