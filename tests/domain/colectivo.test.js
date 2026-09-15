import { describe, expect, test } from '@jest/globals';
import { Colectivo } from '../../src/domain/colectivo/colectivo.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Almas Caritativas',
  descripcion: 'Ayuda sin pedir nada a cambio',
  tipoColectivo: 'ONG',
  ...extra,
});

describe('Colectivo', () => {
  test('arranca sin proyectos si no se indican', () => {
    const colectivo = new Colectivo(datosColectivo());

    expect(colectivo.proyectos).toEqual([]);
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const colectivo = new Colectivo(datosColectivo());

      colectivo.asignarId(7);

      expect(colectivo.id).toBe(7);
    });
  });

  describe('cargarProyecto', () => {
    test('agrega el proyecto a la lista', () => {
      const colectivo = new Colectivo(datosColectivo());
      const proyecto = { id: 1, titulo: 'Sitio web institucional' };

      colectivo.cargarProyecto(proyecto);

      expect(colectivo.proyectos).toEqual([proyecto]);
    });

    test('conserva el orden de carga al agregar varios proyectos', () => {
      const colectivo = new Colectivo(datosColectivo());
      const primero = { id: 1, titulo: 'Primero' };
      const segundo = { id: 2, titulo: 'Segundo' };

      colectivo.cargarProyecto(primero);
      colectivo.cargarProyecto(segundo);

      expect(colectivo.proyectos).toEqual([primero, segundo]);
    });
  });
});
