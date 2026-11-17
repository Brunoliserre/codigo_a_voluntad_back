import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';
import { appConSesion, comoUsuario } from '../helpers/sesion.js';

// Flujo de postulaciones por HTTP: quién puede hacer cada cosa, los estados que se aceptan en el
// body y que una postulación ajena no se pueda tocar. La sesión se simula con tests/helpers/sesion.js

let servidor;
let baseUrl;
let habilidad;
let colectivo;
let otroColectivo;
let proyecto;
let otroProyecto;
let perfilId;
let ana;
let beto;

const delColectivo = (c) => ({ id: `u-${c.id}`, rol: 'COLECTIVO', colectivoId: c.id });
const deLaColaboradora = (c) => ({ id: `u-${c.id}`, rol: 'COLABORADORA', colaboradoraId: c.id });

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = appConSesion().listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const datosProyecto = (colectivoId, cupo) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  colectivoId,
  perfiles: [
    {
      descripcion: 'Frontend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [habilidad.id],
      cupo,
    },
  ],
});

beforeEach(async () => {
  await limpiarColecciones();

  habilidad = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'React',
  });
  colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
  otroColectivo = await colectivoService.crearColectivo({
    nombre: 'Comedor Alegre',
    descripcion: 'Comedor infantil',
    tipoColectivo: 'ASOCIACION_BARRIAL',
  });
  proyecto = await proyectoService.crearProyecto(datosProyecto(colectivo.id, 1));
  otroProyecto = await proyectoService.crearProyecto(datosProyecto(otroColectivo.id, 1));
  perfilId = proyecto.perfiles[0].id;
  ana = await colaboradoraService.crearColaboradora({
    nickname: 'ana',
    habilidadIds: [habilidad.id],
  });
  beto = await colaboradoraService.crearColaboradora({
    nickname: 'beto',
    habilidadIds: [habilidad.id],
  });
});

const pedir = async ({ metodo, ruta, body }, usuario) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(usuario && comoUsuario(usuario)) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json().catch(() => null) };
};

const postularse = (colaboradora, extra = {}) =>
  pedir(
    {
      metodo: 'POST',
      ruta: `/proyectos/${proyecto.id}/postulaciones`,
      body: { perfilId, ...extra },
    },
    deLaColaboradora(colaboradora)
  );

const resolverComoColectivo = (postulacionId, body, usuario = delColectivo(colectivo)) =>
  pedir(
    {
      metodo: 'PATCH',
      ruta: `/proyectos/${proyecto.id}/postulaciones/${postulacionId}`,
      body,
    },
    usuario
  );

const resolverComoColaboradora = (colaboradora, postulacionId, body) =>
  pedir(
    {
      metodo: 'PATCH',
      ruta: `/colaboradoras/${colaboradora.id}/postulaciones/${postulacionId}`,
      body,
    },
    deLaColaboradora(colaboradora)
  );

describe('POST /proyectos/:id/postulaciones', () => {
  test('la colaboradora se postula y queda PENDIENTE; la identidad sale de la sesión', async () => {
    const { status, cuerpo } = await postularse(ana);

    expect(status).toBe(201);
    expect(cuerpo.estado).toBe('PENDIENTE');
    expect(cuerpo.colaboradora.id).toBe(ana.id);
    expect(cuerpo.fechaInicio).toBeNull();
  });

  test('sin sesión responde 401 y con una sesión de colectivo, 403', async () => {
    const pedido = {
      metodo: 'POST',
      ruta: `/proyectos/${proyecto.id}/postulaciones`,
      body: { perfilId },
    };

    expect((await pedir(pedido)).status).toBe(401);
    expect((await pedir(pedido, delColectivo(colectivo))).status).toBe(403);
  });

  test('no acepta que el body diga quién se postula', async () => {
    const { status } = await postularse(ana, { colaboradoraId: beto.id });

    expect(status).toBe(400);
  });

  test('postularse dos veces al mismo perfil responde 409 con POSTULACION_EN_CURSO', async () => {
    await postularse(ana);

    const { status, cuerpo } = await postularse(ana);

    expect(status).toBe(409);
    expect(cuerpo.codigo).toBe('POSTULACION_EN_CURSO');
  });

  test('un perfil que no pertenece al proyecto responde 422', async () => {
    const { status } = await postularse(ana, { perfilId: otroProyecto.perfiles[0].id });

    expect(status).toBe(422);
  });
});

describe('GET de postulaciones', () => {
  test('el colectivo dueño ve las de su proyecto y otro colectivo recibe 403', async () => {
    await postularse(ana);
    const ruta = `/proyectos/${proyecto.id}/postulaciones`;

    const dueno = await pedir({ metodo: 'GET', ruta }, delColectivo(colectivo));
    const ajeno = await pedir({ metodo: 'GET', ruta }, delColectivo(otroColectivo));

    expect(dueno.status).toBe(200);
    expect(dueno.cuerpo.resultados).toHaveLength(1);
    expect(dueno.cuerpo.total).toBe(1);
    expect(ajeno.status).toBe(403);
    expect(ajeno.cuerpo.codigo).toBe('SIN_PERMISO');
    const anonimo = await pedir({ metodo: 'GET', ruta });
    expect(anonimo.status).toBe(401);
    expect(anonimo.cuerpo.codigo).toBe('NO_AUTENTICADO');
  });

  test('la colaboradora ve las suyas y no las de otra', async () => {
    await postularse(ana);
    const ruta = `/colaboradoras/${ana.id}/postulaciones`;

    const propia = await pedir({ metodo: 'GET', ruta }, deLaColaboradora(ana));
    const ajena = await pedir({ metodo: 'GET', ruta }, deLaColaboradora(beto));

    expect(propia.status).toBe(200);
    expect(propia.cuerpo.resultados).toHaveLength(1);
    expect(propia.cuerpo.total).toBe(1);
    expect(ajena.status).toBe(403);
  });
});

describe('quién se postula: visible salvo que sea anónima', () => {
  let carla;

  beforeEach(async () => {
    carla = await colaboradoraService.crearColaboradora({
      nickname: 'carla',
      presentacion: 'Hago frontend hace tres años',
      habilidadIds: [habilidad.id],
    });
  });

  const postulacionesDelProyecto = () =>
    pedir(
      { metodo: 'GET', ruta: `/proyectos/${proyecto.id}/postulaciones` },
      delColectivo(colectivo)
    );

  test('una pendiente no anónima dice quién es desde el principio', async () => {
    await postularse(carla);

    const { cuerpo } = await postulacionesDelProyecto();

    const [postulacion] = cuerpo.resultados;
    expect(postulacion.colaboradora).toEqual({ id: carla.id, nombreVisible: 'carla' });
    expect(postulacion.postulante.presentacion).toBe('Hago frontend hace tres años');
  });

  test('una pendiente anónima muestra habilidades y presentación, sin decir quién es', async () => {
    await postularse(carla, { anonima: true });

    const { status, cuerpo } = await postulacionesDelProyecto();

    expect(status).toBe(200);
    const [postulacion] = cuerpo.resultados;
    expect(postulacion.colaboradora).toBeNull();
    expect(postulacion.postulante.presentacion).toBe('Hago frontend hace tres años');
    expect(postulacion.postulante.habilidades.map((h) => h.codigo)).toEqual([habilidad.codigo]);
    expect(JSON.stringify(cuerpo)).not.toContain(carla.id);
    expect(JSON.stringify(cuerpo)).not.toContain('carla');
  });

  test('al aceptarla ve quién es, aunque sea anónima', async () => {
    const { cuerpo: creada } = await postularse(carla, { anonima: true });

    const { cuerpo: aceptada } = await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' });
    const { cuerpo: listado } = await postulacionesDelProyecto();

    const identidad = { id: carla.id, nombreVisible: 'carla' };
    expect(aceptada.colaboradora).toEqual(identidad);
    expect(listado.resultados[0].colaboradora).toEqual(identidad);
    expect(listado.resultados[0].postulante.presentacion).toBe('Hago frontend hace tres años');
  });

  test('una anónima aceptada sigue sin identidad en la página pública del proyecto', async () => {
    const { cuerpo: creada } = await postularse(carla, { anonima: true });
    await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' });

    const { cuerpo } = await pedir({ metodo: 'GET', ruta: `/proyectos/${proyecto.id}` });

    expect(cuerpo.colaboraciones[0].colaboradora).toBeNull();
  });

  test('al rechazar una anónima sigue sin saber quién es', async () => {
    const { cuerpo: creada } = await postularse(carla, { anonima: true });

    const { status, cuerpo } = await resolverComoColectivo(creada.id, { estado: 'RECHAZADA' });

    expect(status).toBe(200);
    expect(cuerpo.colaboradora).toBeNull();
    expect(cuerpo.postulante.habilidades).toHaveLength(1);
  });

  test('la colaboradora ve sus postulaciones como siempre', async () => {
    await postularse(carla);

    const { cuerpo } = await pedir(
      { metodo: 'GET', ruta: `/colaboradoras/${carla.id}/postulaciones` },
      deLaColaboradora(carla)
    );

    expect(cuerpo.resultados[0].colaboradora).toEqual({ id: carla.id, nombreVisible: 'carla' });
    expect(cuerpo.resultados[0]).not.toHaveProperty('postulante');
  });
});

describe('PATCH /proyectos/:id/postulaciones/:postulacionId (colectivo)', () => {
  test('acepta una postulación y completa la fecha de inicio', async () => {
    const { cuerpo: creada } = await postularse(ana);

    const { status, cuerpo } = await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' });

    expect(status).toBe(200);
    expect(cuerpo.estado).toBe('ACEPTADA');
    expect(cuerpo.fechaInicio).not.toBeNull();
  });

  test('con el cupo completo la segunda aceptación responde 409', async () => {
    const { cuerpo: deAna } = await postularse(ana);
    const { cuerpo: deBeto } = await postularse(beto);
    await resolverComoColectivo(deAna.id, { estado: 'ACEPTADA' });

    const { status } = await resolverComoColectivo(deBeto.id, { estado: 'ACEPTADA' });

    expect(status).toBe(409);
  });

  test('rechaza una postulación y la persona ya no puede volver a postularse', async () => {
    const { cuerpo: creada } = await postularse(ana);

    const { cuerpo } = await resolverComoColectivo(creada.id, { estado: 'RECHAZADA' });

    expect(cuerpo.estado).toBe('RECHAZADA');
    const reintento = await postularse(ana);
    expect(reintento.status).toBe(409);
    expect(reintento.cuerpo.codigo).toBe('POSTULACION_RECHAZADA');
  });

  test('da de baja a una aceptada con motivo, y libera el cupo', async () => {
    const { cuerpo: deAna } = await postularse(ana);
    const { cuerpo: deBeto } = await postularse(beto);
    await resolverComoColectivo(deAna.id, { estado: 'ACEPTADA' });

    const baja = await resolverComoColectivo(deAna.id, {
      estado: 'FINALIZADA',
      motivo: 'Dejó de responder',
    });
    const aceptacionDeBeto = await resolverComoColectivo(deBeto.id, { estado: 'ACEPTADA' });

    expect(baja.status).toBe(200);
    expect(baja.cuerpo.estado).toBe('FINALIZADA');
    expect(baja.cuerpo.bajaPor).toBe('COLECTIVO');
    expect(baja.cuerpo.motivoBaja).toBe('Dejó de responder');
    expect(aceptacionDeBeto.status).toBe(200);
  });

  test('dar de baja una pendiente responde 409', async () => {
    const { cuerpo: creada } = await postularse(ana);

    expect((await resolverComoColectivo(creada.id, { estado: 'FINALIZADA' })).status).toBe(409);
  });

  test('el colectivo no puede pedir CANCELADA ni un motivo fuera de la baja (400)', async () => {
    const { cuerpo: creada } = await postularse(ana);

    expect((await resolverComoColectivo(creada.id, { estado: 'CANCELADA' })).status).toBe(400);
    expect(
      (await resolverComoColectivo(creada.id, { estado: 'RECHAZADA', motivo: 'x' })).status
    ).toBe(400);
    expect((await resolverComoColectivo(creada.id, {})).status).toBe(400);
  });

  test('otro colectivo recibe 403 y sin sesión 401', async () => {
    const { cuerpo: creada } = await postularse(ana);

    expect(
      (await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' }, delColectivo(otroColectivo)))
        .status
    ).toBe(403);
    expect((await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' }, null)).status).toBe(401);
  });

  test('una postulación de otro proyecto responde 404 aunque el proyecto de la URL sea propio', async () => {
    const { cuerpo: deOtroProyecto } = await pedir(
      {
        metodo: 'POST',
        ruta: `/proyectos/${otroProyecto.id}/postulaciones`,
        body: { perfilId: otroProyecto.perfiles[0].id },
      },
      deLaColaboradora(ana)
    );

    const { status } = await resolverComoColectivo(deOtroProyecto.id, { estado: 'ACEPTADA' });

    expect(status).toBe(404);
  });
});

describe('PATCH /colaboradoras/:id/postulaciones/:postulacionId (colaboradora)', () => {
  test('cancela su postulación pendiente y puede volver a postularse', async () => {
    const { cuerpo: creada } = await postularse(ana);

    const { status, cuerpo } = await resolverComoColaboradora(ana, creada.id, {
      estado: 'CANCELADA',
    });

    expect(status).toBe(200);
    expect(cuerpo.estado).toBe('CANCELADA');
    expect((await postularse(ana)).status).toBe(201);
  });

  test('se desanota de una aceptada con origen COLABORADORA y ya no puede volver', async () => {
    const { cuerpo: creada } = await postularse(ana);
    await resolverComoColectivo(creada.id, { estado: 'ACEPTADA' });

    const { status, cuerpo } = await resolverComoColaboradora(ana, creada.id, {
      estado: 'FINALIZADA',
      motivo: 'No me da el tiempo',
    });

    expect(status).toBe(200);
    expect(cuerpo.bajaPor).toBe('COLABORADORA');
    expect(cuerpo.motivoBaja).toBe('No me da el tiempo');
    const reintento = await postularse(ana);
    expect(reintento.status).toBe(409);
    expect(reintento.cuerpo.codigo).toBe('POSTULACION_DADA_DE_BAJA');
  });

  test('la colaboradora no puede aceptarse a sí misma (400)', async () => {
    const { cuerpo: creada } = await postularse(ana);

    expect((await resolverComoColaboradora(ana, creada.id, { estado: 'ACEPTADA' })).status).toBe(
      400
    );
  });

  test('no puede tocar la postulación de otra colaboradora', async () => {
    const { cuerpo: deAna } = await postularse(ana);

    // Beto usa su propia URL con el id de la postulación de Ana: 404
    const propiaUrl = await resolverComoColaboradora(beto, deAna.id, { estado: 'CANCELADA' });
    // Y con la URL de Ana: 403, porque no es ella
    const urlAjena = await pedir(
      {
        metodo: 'PATCH',
        ruta: `/colaboradoras/${ana.id}/postulaciones/${deAna.id}`,
        body: { estado: 'CANCELADA' },
      },
      deLaColaboradora(beto)
    );

    expect(propiaUrl.status).toBe(404);
    expect(urlAjena.status).toBe(403);
  });
});

describe('desanotación de todo el proyecto', () => {
  test('cancela las otras postulaciones pendientes de la persona en el proyecto', async () => {
    const otroPerfil = await proyectoService.agregarPerfil(proyecto.id, {
      descripcion: 'Backend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [habilidad.id],
    });
    const { cuerpo: aceptada } = await postularse(ana);
    await resolverComoColectivo(aceptada.id, { estado: 'ACEPTADA' });
    const { cuerpo: pendiente } = await pedir(
      {
        metodo: 'POST',
        ruta: `/proyectos/${proyecto.id}/postulaciones`,
        body: { perfilId: otroPerfil.id },
      },
      deLaColaboradora(ana)
    );

    await resolverComoColaboradora(ana, aceptada.id, { estado: 'FINALIZADA' });

    const { cuerpo: lista } = await pedir(
      { metodo: 'GET', ruta: `/colaboradoras/${ana.id}/postulaciones` },
      deLaColaboradora(ana)
    );
    const estados = Object.fromEntries(lista.resultados.map((p) => [p.id, p.estado]));
    expect(estados[aceptada.id]).toBe('FINALIZADA');
    expect(estados[pendiente.id]).toBe('CANCELADA');
  });
});

// Reglas de no re-postulación (colaboracion.service#exigirQuePuedaPostularse). Un rechazo o una baja
// son permanentes para todo el proyecto, y no puede haber dos postulaciones en pie para el mismo
// perfil. Al final, los casos que sí se permiten, para que la regla no quede más amplia de lo debido
describe('no re-postulación', () => {
  let otroPerfil;

  beforeEach(async () => {
    // Sin cupo, para poder aceptar a más de una persona en el mismo perfil
    await proyectoService.actualizarPerfil(proyecto.id, perfilId, { cupo: null });
    otroPerfil = await proyectoService.agregarPerfil(proyecto.id, {
      descripcion: 'Backend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [habilidad.id],
    });
  });

  const postularseA = (colaboradora, perfil, extra = {}) =>
    pedir(
      {
        metodo: 'POST',
        ruta: `/proyectos/${proyecto.id}/postulaciones`,
        body: { perfilId: perfil, ...extra },
      },
      deLaColaboradora(colaboradora)
    );

  const aceptada = async (colaboradora, perfil = perfilId) => {
    const { cuerpo } = await postularseA(colaboradora, perfil);
    await resolverComoColectivo(cuerpo.id, { estado: 'ACEPTADA' });
    return cuerpo;
  };

  const esperarBloqueo = (respuesta, motivo) => {
    expect(respuesta.status).toBe(409);
    expect(respuesta.cuerpo.message).toMatch(motivo);
  };

  describe('después de un rechazo', () => {
    const rechazada = async (extra = {}) => {
      const { cuerpo } = await postularseA(ana, perfilId, extra);
      await resolverComoColectivo(cuerpo.id, { estado: 'RECHAZADA' });
    };

    test('no puede volver a postularse al mismo perfil', async () => {
      await rechazada();

      esperarBloqueo(await postularseA(ana, perfilId), /fue rechazada/);
    });

    test('tampoco a otro perfil del mismo proyecto', async () => {
      await rechazada();

      esperarBloqueo(await postularseA(ana, otroPerfil.id), /fue rechazada/);
    });

    test('postularse como anónima no evita el bloqueo', async () => {
      await rechazada({ anonima: true });

      esperarBloqueo(await postularseA(ana, perfilId, { anonima: true }), /fue rechazada/);
    });
  });

  describe('después de una baja', () => {
    test('si la dio de baja el colectivo, no puede volver a ningún perfil', async () => {
      const deAna = await aceptada(ana);
      await resolverComoColectivo(deAna.id, { estado: 'FINALIZADA', motivo: 'Dejó de responder' });

      esperarBloqueo(await postularseA(ana, perfilId), /fue dada de baja/);
      esperarBloqueo(await postularseA(ana, otroPerfil.id), /fue dada de baja/);
    });

    test('si se dio de baja ella misma, no puede volver a ningún perfil', async () => {
      const deAna = await aceptada(ana);
      await resolverComoColaboradora(ana, deAna.id, { estado: 'FINALIZADA' });

      esperarBloqueo(await postularseA(ana, perfilId), /fue dada de baja/);
      esperarBloqueo(await postularseA(ana, otroPerfil.id), /fue dada de baja/);
    });

    test('si la baja fue por el cierre del proyecto, el proyecto ya no recibe postulaciones', async () => {
      await aceptada(ana);
      await proyectoService.finalizarProyecto(proyecto.id);

      const respuesta = await postularseA(ana, perfilId);

      expect(respuesta.status).toBe(409);
      expect(respuesta.cuerpo.message).toMatch(/finalizado/);
    });
  });

  describe('con una postulación en curso en el mismo perfil', () => {
    test('si está pendiente, no puede postularse de nuevo', async () => {
      await postularseA(ana, perfilId);

      esperarBloqueo(await postularseA(ana, perfilId), /en curso/);
    });

    test('si ya fue aceptada, tampoco', async () => {
      await aceptada(ana);

      esperarBloqueo(await postularseA(ana, perfilId), /en curso/);
    });
  });

  describe('lo que sí se permite', () => {
    test('después de cancelar puede volver a postularse', async () => {
      const { cuerpo } = await postularseA(ana, perfilId);
      await resolverComoColaboradora(ana, cuerpo.id, { estado: 'CANCELADA' });

      expect((await postularseA(ana, perfilId)).status).toBe(201);
    });

    test('con una aceptada en un perfil puede postularse a otro perfil del proyecto', async () => {
      await aceptada(ana);

      expect((await postularseA(ana, otroPerfil.id)).status).toBe(201);
    });

    test('un rechazo en un proyecto no le impide postularse a otro', async () => {
      const { cuerpo } = await postularseA(ana, perfilId);
      await resolverComoColectivo(cuerpo.id, { estado: 'RECHAZADA' });
      const otroProyectoDelColectivo = await proyectoService.crearProyecto(
        datosProyecto(colectivo.id, 1)
      );

      const respuesta = await pedir(
        {
          metodo: 'POST',
          ruta: `/proyectos/${otroProyectoDelColectivo.id}/postulaciones`,
          body: { perfilId: otroProyectoDelColectivo.perfiles[0].id },
        },
        deLaColaboradora(ana)
      );

      expect(respuesta.status).toBe(201);
    });

    test('el rechazo de una persona no afecta a otra', async () => {
      const { cuerpo } = await postularseA(ana, perfilId);
      await resolverComoColectivo(cuerpo.id, { estado: 'RECHAZADA' });

      expect((await postularseA(beto, perfilId)).status).toBe(201);
    });
  });
});

describe('métodos no permitidos', () => {
  test.each([
    ['DELETE', () => `/proyectos/${proyecto.id}/postulaciones`],
    ['PUT', () => `/proyectos/${proyecto.id}/postulaciones/${ana.id}`],
    ['POST', () => `/colaboradoras/${ana.id}/postulaciones`],
  ])('%s responde 405', async (metodo, ruta) => {
    const { status } = await pedir({ metodo, ruta: ruta() }, delColectivo(colectivo));

    expect(status).toBe(405);
  });
});
