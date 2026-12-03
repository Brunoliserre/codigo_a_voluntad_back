import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import { OrigenBaja } from '../../src/domain/colaboracion/estado-colaboracion.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// GET /colaboraciones y GET /colaboraciones/:id son públicos: muestran solo participaciones
// (ACEPTADA o FINALIZADA), como la página del proyecto. Las postulaciones pendientes, rechazadas o
// canceladas quedan entre la persona y el colectivo. El escenario se arma con los services y se
// consulta por HTTP sin sesión.

let servidor;
let baseUrl;
let proyecto;
let deAna;
let deBeto;
let deCarla;
let deDani;
let deEli;
let deFede;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

const obtener = async (ruta) => {
  const respuesta = await fetch(`${baseUrl}${ruta}`);
  return { status: respuesta.status, cuerpo: await respuesta.json().catch(() => null) };
};

beforeEach(async () => {
  await limpiarColecciones();

  const habilidad = await habilidadService.crearHabilidad({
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
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [habilidad.id],
      },
    ],
  });

  const postular = async (nickname, extra = {}) => {
    const colaboradora = await colaboradoraService.crearColaboradora({
      nickname,
      mediosDeContacto: [{ tipo: 'EMAIL', valor: `${nickname}@mail.com` }],
      habilidadIds: [habilidad.id],
    });
    return colaboracionService.postular({
      proyectoId: proyecto.id,
      perfilId: proyecto.perfiles[0].id,
      colaboradoraId: colaboradora.id,
      ...extra,
    });
  };

  // ana participa, beto participa en forma anónima, dani participó (la dieron de baja con un
  // motivo); carla quedó pendiente, eli fue rechazada y fede canceló
  deAna = await colaboracionService.aceptar((await postular('ana')).id);
  deBeto = await colaboracionService.aceptar((await postular('beto', { anonima: true })).id);
  deCarla = await postular('carla');
  deDani = await colaboracionService.aceptar((await postular('dani')).id);
  await colaboracionService.desanotar({
    proyectoId: proyecto.id,
    colaboradoraId: deDani.colaboradora.id,
    origen: OrigenBaja.COLECTIVO,
    motivo: 'No cumplió con lo acordado',
  });
  deEli = await colaboracionService.rechazar((await postular('eli')).id);
  deFede = await colaboracionService.cancelar((await postular('fede')).id);
});

describe('GET /colaboraciones', () => {
  test('responde 200 sin sesión, solo con las participaciones', async () => {
    const { status, cuerpo } = await obtener('/colaboraciones');

    expect(status).toBe(200);
    expect(cuerpo.resultados.map((c) => c.id).sort()).toEqual(
      [deAna.id, deBeto.id, deDani.id].sort()
    );
  });

  test('no expone postulaciones pendientes, rechazadas ni canceladas', async () => {
    const { cuerpo } = await obtener('/colaboraciones');

    const ids = cuerpo.resultados.map((c) => c.id);
    for (const postulacion of [deCarla, deEli, deFede]) expect(ids).not.toContain(postulacion.id);
    for (const colaboracion of cuerpo.resultados) {
      expect(['ACEPTADA', 'FINALIZADA']).toContain(colaboracion.estado);
    }
  });

  test('no incluye el motivo ni el origen de la baja', async () => {
    const { cuerpo } = await obtener('/colaboraciones');

    const finalizada = cuerpo.resultados.find((c) => c.id === deDani.id);
    expect(finalizada.estado).toBe('FINALIZADA');
    for (const colaboracion of cuerpo.resultados) {
      expect(colaboracion).not.toHaveProperty('motivoBaja');
      expect(colaboracion).not.toHaveProperty('bajaPor');
    }
  });

  test('una anónima figura sin decir quién la hizo', async () => {
    const { cuerpo } = await obtener('/colaboraciones');

    expect(cuerpo.resultados.find((c) => c.id === deBeto.id)).toMatchObject({
      anonima: true,
      colaboradora: null,
    });
    expect(cuerpo.resultados.find((c) => c.id === deAna.id).colaboradora).toMatchObject({
      nombreVisible: 'ana',
    });
  });

  test('viene paginado: el total cuenta solo las participaciones, no las postulaciones', async () => {
    const { cuerpo } = await obtener('/colaboraciones');

    expect(cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 3, totalPaginas: 1 });
  });

  test('limite y pagina recortan el resultado sin mezclar las páginas', async () => {
    const primera = await obtener('/colaboraciones?limite=2&pagina=1');
    const segunda = await obtener('/colaboraciones?limite=2&pagina=2');

    expect(primera.cuerpo).toMatchObject({ limite: 2, total: 3, totalPaginas: 2 });
    expect(primera.cuerpo.resultados).toHaveLength(2);
    expect(segunda.cuerpo.resultados).toHaveLength(1);
    const ids = [...primera.cuerpo.resultados, ...segunda.cuerpo.resultados].map((c) => c.id);
    expect(new Set(ids).size).toBe(3);
  });

  test('ordena de la más nueva a la más vieja, y al revés con orden=antiguos', async () => {
    const recientes = await obtener('/colaboraciones');
    const antiguos = await obtener('/colaboraciones?orden=antiguos');

    const idsRecientes = recientes.cuerpo.resultados.map((c) => c.id);
    const idsAntiguos = antiguos.cuerpo.resultados.map((c) => c.id);
    expect(idsRecientes).toEqual([deDani.id, deBeto.id, deAna.id]);
    expect(idsAntiguos).toEqual([...idsRecientes].reverse());
  });

  test.each([['limite=0'], ['limite=51'], ['pagina=0'], ['orden=azar'], ['desconocido=1']])(
    'un parámetro inválido (%s) responde 400 con DATOS_INVALIDOS',
    async (consulta) => {
      const { status, cuerpo } = await obtener(`/colaboraciones?${consulta}`);

      expect(status).toBe(400);
      expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    }
  );
});

describe('GET /colaboraciones/:id', () => {
  test('responde 200 con una participación, sin el motivo de la baja', async () => {
    const { status, cuerpo } = await obtener(`/colaboraciones/${deDani.id}`);

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ id: deDani.id, estado: 'FINALIZADA' });
    expect(cuerpo).not.toHaveProperty('motivoBaja');
  });

  test.each([
    ['pendiente', () => deCarla],
    ['rechazada', () => deEli],
    ['cancelada', () => deFede],
  ])('una postulación %s responde 404, como si no existiera', async (_estado, cual) => {
    const { status, cuerpo } = await obtener(`/colaboraciones/${cual().id}`);

    expect(status).toBe(404);
    expect(cuerpo.message).toBe(`No existe la colaboración con el id ${cual().id}`);
  });
});
