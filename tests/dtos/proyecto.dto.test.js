import { describe, expect, test } from '@jest/globals';
import * as proyectoDTO from '../../src/dtos/proyecto.dto.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Colectivo } from '../../src/domain/colectivo/colectivo.js';
import { Ubicacion } from '../../src/domain/colectivo/ubicacion.js';

const crearColectivo = (ubicacion) =>
  new Colectivo({
    id: '507f1f77-bcf8-46cd-a799-439011000000',
    nombre: 'Almas Caritativas',
    descripcion: 'Una causa',
    tipoColectivo: 'ONG',
    ubicacion,
  });

const crearProyecto = (colectivo) => {
  const proyecto = new Proyecto({
    id: '507f191e-810c-4197-a29d-e860ea000000',
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    colectivoId: colectivo?.id ?? null,
  });
  if (colectivo) proyecto.cargarColectivo(colectivo);
  return proyecto;
};

describe('colectivo embebido en el proyecto', () => {
  test('trae la ubicación con los nombres cuando se completaron desde el snapshot de Geo', () => {
    const ubicacion = new Ubicacion({
      provinciaId: '14',
      provinciaNombre: 'Córdoba',
      municipioId: '140077',
      municipioNombre: 'Córdoba',
      localidadId: '1401401002',
      localidadNombre: 'La Floresta',
    });

    const { colectivo } = proyectoDTO.desde(crearProyecto(crearColectivo(ubicacion)));

    expect(colectivo).toEqual({
      id: '507f1f77-bcf8-46cd-a799-439011000000',
      nombre: 'Almas Caritativas',
      ubicacion: {
        provincia: { id: '14', nombre: 'Córdoba' },
        municipio: { id: '140077', nombre: 'Córdoba' },
        localidad: { id: '1401401002', nombre: 'La Floresta' },
      },
    });
  });

  test('un colectivo sin municipio lo informa como null', () => {
    const ubicacion = new Ubicacion({
      provinciaId: '14',
      provinciaNombre: 'Córdoba',
      localidadId: '1401401002',
      localidadNombre: 'La Floresta',
    });

    const { colectivo } = proyectoDTO.desde(crearProyecto(crearColectivo(ubicacion)));

    expect(colectivo.ubicacion.municipio).toBeNull();
  });

  test('sin el snapshot de Geo, mantiene los ids y deja los nombres en null', () => {
    const ubicacion = new Ubicacion({ provinciaId: '14', localidadId: '1401401002' });

    const { colectivo } = proyectoDTO.desde(crearProyecto(crearColectivo(ubicacion)));

    expect(colectivo.ubicacion.provincia).toEqual({ id: '14', nombre: null });
    expect(colectivo.ubicacion.localidad).toEqual({ id: '1401401002', nombre: null });
  });

  test.each([
    ['sin ubicación', null],
    ['con una ubicación sin provincia', new Ubicacion({})],
  ])('un colectivo de alcance nacional (%s) trae ubicacion null', (_caso, ubicacion) => {
    const { colectivo } = proyectoDTO.desde(crearProyecto(crearColectivo(ubicacion)));

    expect(colectivo.ubicacion).toBeNull();
  });

  test('un proyecto sin colectivo cargado informa colectivo null', () => {
    expect(proyectoDTO.desde(crearProyecto(null)).colectivo).toBeNull();
  });
});
