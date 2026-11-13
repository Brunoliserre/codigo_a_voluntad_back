import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ZodError } from 'zod';
import {
  esDuenoDelProyecto,
  esElColectivo,
  esLaColaboradora,
  requiereRol,
  requiereSesion,
} from '../../src/middlewares/autorizacion.js';
import { NoAutenticadoError } from '../../src/errors/NoAutenticadoError.js';
import { SinPermisoError } from '../../src/errors/SinPermisoError.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// Los middlewares se prueban sueltos, con un req armado a mano: req.usuario es lo que deja el
// middleware de sesión según el contrato documentado en autorizacion.js

const ID_INEXISTENTE = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';
const OTRO_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000001';

const usuarioColectivo = (colectivoId) => ({ id: 'u1', rol: 'COLECTIVO', colectivoId });
const usuarioColaboradora = (colaboradoraId) => ({ id: 'u2', rol: 'COLABORADORA', colaboradoraId });

describe('requiereSesion', () => {
  test('sin usuario responde 401', () => {
    const next = jest.fn();
    expect(() => requiereSesion({}, {}, next)).toThrow(NoAutenticadoError);
    expect(next).not.toHaveBeenCalled();
  });

  test('con usuario deja pasar', () => {
    const next = jest.fn();
    requiereSesion({ usuario: usuarioColectivo(OTRO_ID) }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('requiereRol', () => {
  test('sin usuario responde 401, no 403', () => {
    expect(() => requiereRol('COLECTIVO')({}, {}, jest.fn())).toThrow(NoAutenticadoError);
  });

  test('con otro rol responde 403', () => {
    const req = { usuario: usuarioColaboradora(OTRO_ID) };
    expect(() => requiereRol('COLECTIVO')(req, {}, jest.fn())).toThrow(SinPermisoError);
  });

  test('con el rol pedido deja pasar', () => {
    const next = jest.fn();
    requiereRol('COLECTIVO')({ usuario: usuarioColectivo(OTRO_ID) }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('acepta cualquiera de varios roles', () => {
    const next = jest.fn();
    const req = { usuario: { id: 'u3', rol: 'ADMIN' } };
    requiereRol('COLECTIVO', 'ADMIN')(req, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('esLaColaboradora', () => {
  test('sin usuario responde 401', () => {
    const req = { params: { id: OTRO_ID } };
    expect(() => esLaColaboradora(req, {}, jest.fn())).toThrow(NoAutenticadoError);
  });

  test('otra colaboradora responde 403', () => {
    const req = { params: { id: OTRO_ID }, usuario: usuarioColaboradora(ID_INEXISTENTE) };
    expect(() => esLaColaboradora(req, {}, jest.fn())).toThrow(SinPermisoError);
  });

  test('un colectivo responde 403', () => {
    const req = { params: { id: OTRO_ID }, usuario: usuarioColectivo(OTRO_ID) };
    expect(() => esLaColaboradora(req, {}, jest.fn())).toThrow(SinPermisoError);
  });

  test('la misma colaboradora deja pasar', () => {
    const next = jest.fn();
    esLaColaboradora({ params: { id: OTRO_ID }, usuario: usuarioColaboradora(OTRO_ID) }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('esElColectivo', () => {
  test('sin usuario responde 401', () => {
    const req = { params: { id: OTRO_ID } };
    expect(() => esElColectivo(req, {}, jest.fn())).toThrow(NoAutenticadoError);
  });

  test('otro colectivo responde 403', () => {
    const req = { params: { id: OTRO_ID }, usuario: usuarioColectivo(ID_INEXISTENTE) };
    expect(() => esElColectivo(req, {}, jest.fn())).toThrow(SinPermisoError);
  });

  test('una colaboradora responde 403', () => {
    const req = { params: { id: OTRO_ID }, usuario: usuarioColaboradora(OTRO_ID) };
    expect(() => esElColectivo(req, {}, jest.fn())).toThrow(SinPermisoError);
  });

  test('el mismo colectivo deja pasar', () => {
    const next = jest.fn();
    esElColectivo({ params: { id: OTRO_ID }, usuario: usuarioColectivo(OTRO_ID) }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('esDuenoDelProyecto', () => {
  let colectivo;
  let proyecto;

  beforeAll(iniciarMongo);
  afterAll(cerrarMongo);

  beforeEach(async () => {
    await limpiarColecciones();
    const react = await habilidadService.crearHabilidad({
      titulo: 'Desarrollo Web React',
      descripcion: 'React',
    });
    colectivo = await colectivoService.crearColectivo({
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
  });

  test('sin usuario responde 401', async () => {
    const req = { params: { id: proyecto.id } };
    await expect(esDuenoDelProyecto(req, {}, jest.fn())).rejects.toThrow(NoAutenticadoError);
  });

  test('un id mal formado responde 400 (ZodError) antes de buscar el proyecto', async () => {
    const req = { params: { id: 'no-es-un-id' }, usuario: usuarioColectivo(colectivo.id) };
    await expect(esDuenoDelProyecto(req, {}, jest.fn())).rejects.toThrow(ZodError);
  });

  test('cualquier id mal formado de la ruta responde 400 aunque el proyecto no exista', async () => {
    const req = {
      params: { id: ID_INEXISTENTE, perfilId: 'no-es-un-id' },
      usuario: usuarioColectivo(colectivo.id),
    };
    const error = await esDuenoDelProyecto(req, {}, jest.fn()).catch((e) => e);

    expect(error).toBeInstanceOf(ZodError);
    expect(error.issues[0].path).toEqual(['perfilId']);
  });

  test('un proyecto inexistente responde 404 antes que 403', async () => {
    const req = { params: { id: ID_INEXISTENTE }, usuario: usuarioColectivo(OTRO_ID) };
    await expect(esDuenoDelProyecto(req, {}, jest.fn())).rejects.toThrow(NotFoundError);
  });

  test('un proyecto de otro colectivo responde 403', async () => {
    const next = jest.fn();
    const req = { params: { id: proyecto.id }, usuario: usuarioColectivo(OTRO_ID) };
    await expect(esDuenoDelProyecto(req, {}, next)).rejects.toThrow(SinPermisoError);
    expect(next).not.toHaveBeenCalled();
  });

  test('una colaboradora responde 403', async () => {
    const req = { params: { id: proyecto.id }, usuario: usuarioColaboradora(OTRO_ID) };
    await expect(esDuenoDelProyecto(req, {}, jest.fn())).rejects.toThrow(SinPermisoError);
  });

  test('el colectivo dueño deja pasar', async () => {
    const next = jest.fn();
    const req = { params: { id: proyecto.id }, usuario: usuarioColectivo(colectivo.id) };
    await esDuenoDelProyecto(req, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});
