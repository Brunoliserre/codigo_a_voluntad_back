import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as colaboracionService from '../../src/services/colaboracion.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// GET /cifras es público y solo cuenta: proyectos ACTIVOS, colectivos, colaboradoras y
// participaciones (colaboraciones ACEPTADAS o FINALIZADAS).

let servidor;
let baseUrl;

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

const obtener = async () => {
  const respuesta = await fetch(`${baseUrl}/cifras`);
  return { status: respuesta.status, cuerpo: await respuesta.json() };
};

describe('GET /cifras', () => {
  test('sin datos responde todo en 0', async () => {
    await limpiarColecciones();

    const { status, cuerpo } = await obtener();

    expect(status).toBe(200);
    expect(cuerpo).toEqual({
      proyectosActivos: 0,
      colectivos: 0,
      colaboradoras: 0,
      colaboraciones: 0,
    });
  });

  describe('con datos', () => {
    beforeAll(async () => {
      await limpiarColecciones();
      const habilidad = await habilidadService.crearHabilidad({
        titulo: 'React',
        descripcion: 'React',
      });
      const nuevoColectivo = (nombre) =>
        colectivoService.crearColectivo({ nombre, descripcion: 'Una causa', tipoColectivo: 'ONG' });
      const colectivo = await nuevoColectivo('Almas Caritativas');
      await nuevoColectivo('Comedor Alegre');

      const nuevoProyecto = (titulo) =>
        proyectoService.crearProyecto({
          titulo,
          descripcion: 'Un proyecto',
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
      const activo1 = await nuevoProyecto('Activo uno');
      await nuevoProyecto('Activo dos');
      const finalizado = await nuevoProyecto('Finalizado');

      const postular = async (nickname, proyecto) => {
        const colaboradora = await colaboradoraService.crearColaboradora({
          nickname,
          mediosDeContacto: [{ tipo: 'EMAIL', valor: `${nickname}@mail.com` }],
          habilidadIds: [habilidad.id],
        });
        return colaboracionService.postular({
          proyectoId: proyecto.id,
          perfilId: proyecto.perfiles[0].id,
          colaboradoraId: colaboradora.id,
        });
      };

      // 2 aceptadas en un proyecto activo; 1 aceptada que queda FINALIZADA al cerrar el proyecto.
      // Una pendiente, una rechazada y una cancelada no cuentan
      await colaboracionService.aceptar((await postular('ana', activo1)).id);
      await colaboracionService.aceptar((await postular('beto', activo1)).id);
      await postular('carla', activo1);
      await colaboracionService.rechazar((await postular('dani', activo1)).id);
      await colaboracionService.cancelar((await postular('eli', activo1)).id);
      await colaboracionService.aceptar((await postular('fede', finalizado)).id);
      await proyectoService.finalizarProyecto(finalizado.id);
    });

    test('cuenta los proyectos ACTIVOS, no los finalizados', async () => {
      const { cuerpo } = await obtener();

      expect(cuerpo.proyectosActivos).toBe(2);
    });

    test('cuenta colectivos y colaboradoras registrados', async () => {
      const { cuerpo } = await obtener();

      expect(cuerpo.colectivos).toBe(2);
      expect(cuerpo.colaboradoras).toBe(6);
    });

    test('las colaboraciones son las aceptadas y las finalizadas, no las postulaciones', async () => {
      const { cuerpo } = await obtener();

      expect(cuerpo.colaboraciones).toBe(3);
    });

    test('responde solo esas cuatro cifras', async () => {
      const { cuerpo } = await obtener();

      expect(Object.keys(cuerpo).sort()).toEqual([
        'colaboraciones',
        'colaboradoras',
        'colectivos',
        'proyectosActivos',
      ]);
    });
  });
});
