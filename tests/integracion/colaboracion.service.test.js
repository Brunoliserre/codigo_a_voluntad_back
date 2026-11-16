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
import { ColaboracionModificadaError } from '../../src/errors/ColaboracionModificadaError.js';
import { EstadoColaboracionInvalidoError } from '../../src/errors/EstadoColaboracionInvalidoError.js';
import * as colaboracionesRepo from '../../src/repositories/colaboracion.repository.js';
import { SinPermisoError } from '../../src/errors/SinPermisoError.js';
import {
  EstadoColaboracion,
  OrigenBaja,
} from '../../src/domain/colaboracion/estado-colaboracion.js';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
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

// Una colaboración en curso: la colaboradora se postula y el colectivo la acepta
const anotarColaboradora = async (extra = {}) => {
  const postulacion = await colaboracionService.postular({
    proyectoId: proyecto.id,
    perfilId: perfil.id,
    colaboradoraId: colaboradora.id,
    ...extra,
  });
  return colaboracionService.aceptar(postulacion.id);
};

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

  test('dos postulaciones simultáneas al mismo perfil dejan una sola pendiente', async () => {
    const resultados = await Promise.allSettled([postularse(), postularse()]);

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const [perdedora] = resultados.filter((r) => r.status === 'rejected');
    expect(perdedora.reason).toBeInstanceOf(PostulacionNoPermitidaError);
    const delProyecto = await colaboracionesRepo.findByProyectoYColaboradora(
      proyecto.id,
      colaboradora.id
    );
    expect(delProyecto).toHaveLength(1);
  });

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

    expect((await colaboracionService.listarPorProyecto(proyecto.id)).total).toBe(1);
  });

  test('no permite volver a postularse después de un rechazo', async () => {
    await resolver(await postularse(), 'rechazar');

    await expect(postularse()).rejects.toThrow(PostulacionNoPermitidaError);
  });

  test('permite volver a postularse después de cancelar', async () => {
    await resolver(await postularse(), 'cancelar');

    const nueva = await postularse();

    expect(nueva.estado).toBe(EstadoColaboracion.PENDIENTE);
    expect((await colaboracionService.listarPorProyecto(proyecto.id)).total).toBe(2);
  });

  describe('listados paginados', () => {
    let vieja;
    let nueva;

    beforeEach(async () => {
      vieja = await postularse();
      await resolver(vieja, 'cancelar');
      nueva = await postularse();
    });

    const ids = ({ resultados }) => resultados.map((c) => c.id);

    test('del proyecto: la más nueva primero, el total cuenta todas y orden antiguos invierte', async () => {
      const primera = await colaboracionService.listarPorProyecto(proyecto.id, { limite: 1 });
      const antiguas = await colaboracionService.listarPorProyecto(proyecto.id, {
        limite: 1,
        orden: 'antiguos',
      });

      expect(ids(primera)).toEqual([nueva.id]);
      expect(primera.total).toBe(2);
      expect(ids(antiguas)).toEqual([vieja.id]);
    });

    test('de la colaboradora: segunda página y total', async () => {
      const segunda = await colaboracionService.listarPorColaboradora(colaboradora.id, {
        pagina: 2,
        limite: 1,
      });

      expect(ids(segunda)).toEqual([vieja.id]);
      expect(segunda.total).toBe(2);
      expect(segunda.pagina).toBe(2);
    });
  });

  test('no permite postularse con la búsqueda cerrada', async () => {
    proyecto.perfiles[0].cerrarBusqueda();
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

  test('un proyecto finalizado se informa antes que una habilidad incompatible', async () => {
    const otraColaboradora = await crearPythonista();
    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(postularse({ colaboradoraId: otraColaboradora.id })).rejects.toThrow(
      ProyectoFinalizadoError
    );
  });

  test('falla si el perfil no pertenece al proyecto', async () => {
    await expect(postularse({ perfilId: ID_INEXISTENTE })).rejects.toThrow(
      ReferenciaInexistenteError
    );
  });

  test('falla si la colaboradora no existe', async () => {
    await expect(postularse({ colaboradoraId: ID_INEXISTENTE })).rejects.toThrow(
      ReferenciaInexistenteError
    );
  });

  test('si no existen ni el proyecto ni la colaboradora, informa primero el proyecto', async () => {
    await expect(
      postularse({ proyectoId: ID_INEXISTENTE, colaboradoraId: ID_INEXISTENTE })
    ).rejects.toThrow('No existe el proyecto');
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

  test('con aceptaciones simultáneas acepta exactamente tantas como lugares libres', async () => {
    await conCupo(1);

    // Se repite porque el resultado de una carrera depende del timing
    for (let intento = 0; intento < 10; intento++) {
      const primera = await postular(await nuevaColaboradora(`a${intento}`));
      const segunda = await postular(await nuevaColaboradora(`b${intento}`));

      const resultados = await Promise.allSettled([
        colaboracionService.aceptar(primera.id),
        colaboracionService.aceptar(segunda.id),
      ]);

      const estados = [await estadoDe(primera), await estadoDe(segunda)];
      expect(estados.filter((e) => e === EstadoColaboracion.ACEPTADA)).toHaveLength(1);
      expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const [perdedora] = resultados.filter((r) => r.status === 'rejected');
      expect(perdedora.reason).toBeInstanceOf(CupoCompletoError);

      // Se libera el lugar para el siguiente intento
      const aceptada = estados[0] === EstadoColaboracion.ACEPTADA ? primera : segunda;
      await colaboracionService.desanotar({
        proyectoId: proyecto.id,
        colaboradoraId: aceptada.colaboradora.id,
        origen: 'COLECTIVO',
      });
    }
  });

  test('con cupo 3 y cinco aceptaciones simultáneas entran exactamente tres', async () => {
    await conCupo(3);
    const colaboradoras = await Promise.all(
      [1, 2, 3, 4, 5].map((n) => nuevaColaboradora(`persona${n}`))
    );
    const postulaciones = await Promise.all(colaboradoras.map(postular));

    await Promise.allSettled(postulaciones.map((p) => colaboracionService.aceptar(p.id)));

    const estados = await Promise.all(postulaciones.map(estadoDe));
    expect(estados.filter((e) => e === EstadoColaboracion.ACEPTADA)).toHaveLength(3);
    expect(estados.filter((e) => e === EstadoColaboracion.PENDIENTE)).toHaveLength(2);
  });

  test('una aceptada anterior a los lugares (sin número) también ocupa cupo', async () => {
    await conCupo(1);
    const otra = await nuevaColaboradora('otra');
    // Una aceptada de antes de las postulaciones: se guardó directo y sin número de lugar
    await colaboracionesRepo.save(
      new Colaboracion({
        proyecto,
        perfil,
        colaboradora,
        estado: EstadoColaboracion.ACEPTADA,
        fechaInicio: new Date(),
      })
    );
    const postulacion = await postular(otra);

    await expect(colaboracionService.aceptar(postulacion.id)).rejects.toThrow(CupoCompletoError);
  });

  test('un lugar liberado por una baja puede ocuparse de nuevo', async () => {
    await conCupo(1);
    const otra = await nuevaColaboradora('otra');
    const primera = await postular(colaboradora);
    const segunda = await postular(otra);
    await colaboracionService.aceptar(primera.id);

    await colaboracionService.desanotar({
      proyectoId: proyecto.id,
      colaboradoraId: colaboradora.id,
      origen: 'COLECTIVO',
    });
    await colaboracionService.aceptar(segunda.id);

    expect(await estadoDe(segunda)).toBe(EstadoColaboracion.ACEPTADA);
  });

  test('aceptar y rechazar a la vez: una sola gana y la otra recibe 409', async () => {
    const postulacion = await postular(colaboradora);

    const resultados = await Promise.allSettled([
      colaboracionService.aceptar(postulacion.id),
      colaboracionService.rechazar(postulacion.id),
    ]);

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const [perdedora] = resultados.filter((r) => r.status === 'rejected');
    expect(perdedora.reason).toBeInstanceOf(EstadoColaboracionInvalidoError);
    const ganadora = resultados.findIndex((r) => r.status === 'fulfilled');
    expect(await estadoDe(postulacion)).toBe(
      ganadora === 0 ? EstadoColaboracion.ACEPTADA : EstadoColaboracion.RECHAZADA
    );
  });

  test('aceptar y cancelar a la vez: una sola gana y la otra recibe 409', async () => {
    const postulacion = await postular(colaboradora);

    const resultados = await Promise.allSettled([
      colaboracionService.aceptar(postulacion.id),
      colaboracionService.cancelar(postulacion.id),
    ]);

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const [perdedora] = resultados.filter((r) => r.status === 'rejected');
    expect(perdedora.reason).toBeInstanceOf(EstadoColaboracionInvalidoError);
    const ganadora = resultados.findIndex((r) => r.status === 'fulfilled');
    expect(await estadoDe(postulacion)).toBe(
      ganadora === 0 ? EstadoColaboracion.ACEPTADA : EstadoColaboracion.CANCELADA
    );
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

  test('si el colectivo y la persona dan la baja a la vez, solo una se registra', async () => {
    const postulacion = await postularse();
    await colaboracionService.aceptar(postulacion.id);

    const resultados = await Promise.allSettled([
      desanotar({ origen: 'COLECTIVO', motivo: 'Del colectivo' }),
      desanotar({ origen: 'COLABORADORA', motivo: 'De la persona' }),
    ]);

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const [perdedora] = resultados.filter((r) => r.status === 'rejected');
    // Según el timing, la segunda ya no encuentra nada activo o encuentra que cambió al guardar
    expect([NotFoundError, ColaboracionModificadaError]).toContain(perdedora.reason.constructor);

    const guardada = await colaboracionService.obtenerColaboracion(postulacion.id);
    const ganadora = resultados.findIndex((r) => r.status === 'fulfilled');
    expect(guardada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(guardada.bajaPor).toBe(ganadora === 0 ? 'COLECTIVO' : 'COLABORADORA');
  });
});

describe('listarColaboraciones', () => {
  test('devuelve lista vacía cuando no hay ninguna', async () => {
    expect(await colaboracionService.listarColaboraciones()).toEqual({
      resultados: [],
      pagina: 1,
      limite: 10,
      total: 0,
    });
  });

  test('devuelve las colaboraciones aceptadas', async () => {
    const creada = await anotarColaboradora();

    const { resultados, total } = await colaboracionService.listarColaboraciones();

    expect(resultados.map((c) => c.id)).toEqual([creada.id]);
    expect(total).toBe(1);
  });

  test('no incluye postulaciones pendientes ni rechazadas', async () => {
    const pendiente = await colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
    });
    await colaboracionService.rechazar(pendiente.id);
    const otra = await colaboradoraService.crearColaboradora({
      nickname: 'otraDev',
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'otradev@mail.com' }],
      habilidadIds: [react.id],
    });
    await colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: otra.id,
    });

    const { resultados, total } = await colaboracionService.listarColaboraciones();
    expect(resultados).toEqual([]);
    expect(total).toBe(0);
  });
});

describe('obtenerColaboracionPublica', () => {
  test('devuelve una aceptada', async () => {
    const creada = await anotarColaboradora();

    expect((await colaboracionService.obtenerColaboracionPublica(creada.id)).id).toBe(creada.id);
  });

  test('una postulación pendiente responde NotFoundError', async () => {
    const pendiente = await colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
    });

    await expect(colaboracionService.obtenerColaboracionPublica(pendiente.id)).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('al finalizar el proyecto', () => {
  const postularA = (colaboradoraId) =>
    colaboracionService.postular({ proyectoId: proyecto.id, perfilId: perfil.id, colaboradoraId });

  const otraConReact = () =>
    colaboradoraService.crearColaboradora({
      nickname: 'otraDev',
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'otradev@mail.com' }],
      habilidadIds: [react.id],
    });

  const elColectivo = () => ({ rol: 'COLECTIVO', colectivoId: proyecto.colectivoId });

  test('las aceptadas quedan FINALIZADAS y las pendientes CANCELADAS, por cierre del proyecto', async () => {
    const aceptada = await postularA(colaboradora.id);
    await colaboracionService.aceptar(aceptada.id);
    const pendiente = await postularA((await otraConReact()).id);

    await proyectoService.finalizarProyecto(proyecto.id);

    const cerradaAceptada = await colaboracionService.obtenerColaboracion(aceptada.id);
    const cerradaPendiente = await colaboracionService.obtenerColaboracion(pendiente.id);
    expect(cerradaAceptada).toMatchObject({
      estado: EstadoColaboracion.FINALIZADA,
      bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    });
    expect(cerradaAceptada.fechaFin).toBeInstanceOf(Date);
    expect(cerradaPendiente).toMatchObject({
      estado: EstadoColaboracion.CANCELADA,
      bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    });
  });

  test('el colectivo pierde el acceso al contacto', async () => {
    const aceptada = await postularA(colaboradora.id);
    await colaboracionService.aceptar(aceptada.id);
    await expect(
      colaboradoraService.obtenerContacto(colaboradora.id, elColectivo())
    ).resolves.toBeDefined();

    await proyectoService.finalizarProyecto(proyecto.id);

    await expect(
      colaboradoraService.obtenerContacto(colaboradora.id, elColectivo())
    ).rejects.toThrow(SinPermisoError);
  });

  test('la participación sigue figurando en el proyecto, ya finalizada', async () => {
    const aceptada = await postularA(colaboradora.id);
    await colaboracionService.aceptar(aceptada.id);

    const finalizado = await proyectoService.finalizarProyecto(proyecto.id);

    expect(finalizado.colaboraciones.map((c) => [c.id, c.estado])).toEqual([
      [aceptada.id, EstadoColaboracion.FINALIZADA],
    ]);
  });

  test('las que ya estaban cerradas no cambian', async () => {
    const rechazada = await postularA(colaboradora.id);
    await colaboracionService.rechazar(rechazada.id);

    await proyectoService.finalizarProyecto(proyecto.id);

    expect(await colaboracionService.obtenerColaboracion(rechazada.id)).toMatchObject({
      estado: EstadoColaboracion.RECHAZADA,
      bajaPor: null,
    });
  });

  test('volver a finalizar con algo más que el estado responde 409 sin tocar las colaboraciones', async () => {
    await proyectoService.finalizarProyecto(proyecto.id);
    const enPie = new Colaboracion({ proyecto, perfil, colaboradora });
    await colaboracionesRepo.save(enPie);

    await expect(
      proyectoService.actualizarProyecto(proyecto.id, {
        estado: Estado.FINALIZADO,
        titulo: 'Otro',
      })
    ).rejects.toThrow(ProyectoFinalizadoError);

    expect((await colaboracionService.obtenerColaboracion(enPie.id)).estado).toBe(
      EstadoColaboracion.PENDIENTE
    );
  });
});

describe('cierre a medias', () => {
  test('una aceptada que quedó abierta en un proyecto finalizado no da acceso al contacto', async () => {
    const aceptada = await anotarColaboradora();
    // Simula un cierre que guardó el proyecto pero no llegó a cerrar sus colaboraciones
    const proyectoGuardado = await proyectoService.obtenerProyecto(proyecto.id);
    proyectoGuardado.finalizar();
    await proyectoService.guardar(proyectoGuardado);
    expect((await colaboracionService.obtenerColaboracion(aceptada.id)).estado).toBe(
      EstadoColaboracion.ACEPTADA
    );

    await expect(
      colaboradoraService.obtenerContacto(colaboradora.id, {
        rol: 'COLECTIVO',
        colectivoId: proyecto.colectivoId,
      })
    ).rejects.toThrow(SinPermisoError);
  });

  test('volver a finalizar cierra lo que quedó en pie', async () => {
    const aceptada = await anotarColaboradora();
    const otra = await colaboradoraService.crearColaboradora({
      nickname: 'otraDev',
      mediosDeContacto: [{ tipo: 'EMAIL', valor: 'otradev@mail.com' }],
      habilidadIds: [react.id],
    });
    const pendiente = await colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: otra.id,
    });
    // Simula un cierre que guardó el proyecto pero no llegó a cerrar sus colaboraciones
    const proyectoGuardado = await proyectoService.obtenerProyecto(proyecto.id);
    proyectoGuardado.finalizar();
    await proyectoService.guardar(proyectoGuardado);

    const finalizado = await proyectoService.finalizarProyecto(proyecto.id);

    expect(finalizado.estaFinalizado()).toBe(true);
    expect(await colaboracionService.obtenerColaboracion(aceptada.id)).toMatchObject({
      estado: EstadoColaboracion.FINALIZADA,
      bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    });
    expect(await colaboracionService.obtenerColaboracion(pendiente.id)).toMatchObject({
      estado: EstadoColaboracion.CANCELADA,
      bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    });
  });
});
