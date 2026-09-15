import { describe, expect, test } from '@jest/globals';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Estado } from '../../src/domain/proyecto/estado.js';
import { Compromiso } from '../../src/domain/compromiso/compromiso.js';

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  compromiso: new Compromiso({ unidad: 'HORAS_SEMANALES', cantidad: 5 }),
  ...extra,
});

describe('Proyecto', () => {
  test('se crea en estado ACTIVO por defecto', () => {
    const proyecto = new Proyecto(datosProyecto());

    expect(proyecto.estado).toBe(Estado.ACTIVO);
    expect(proyecto.estaFinalizado()).toBe(false);
  });

  test('arranca sin habilidades, modalidades ni colaboraciones si no se indican', () => {
    const proyecto = new Proyecto(datosProyecto());

    expect(proyecto.habilidades).toEqual([]);
    expect(proyecto.modalidades).toEqual([]);
    expect(proyecto.colaboraciones).toEqual([]);
  });

  describe('finalizar', () => {
    test('cambia el estado a FINALIZADO', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.finalizar();

      expect(proyecto.estado).toBe(Estado.FINALIZADO);
      expect(proyecto.estaFinalizado()).toBe(true);
    });

    test('es idempotente: finalizar un proyecto ya finalizado no rompe nada', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.finalizar();
      proyecto.finalizar();

      expect(proyecto.estado).toBe(Estado.FINALIZADO);
    });
  });

  describe('asignarId', () => {
    test('asigna el id indicado', () => {
      const proyecto = new Proyecto(datosProyecto());

      proyecto.asignarId(7);

      expect(proyecto.id).toBe(7);
    });
  });

  describe('cargarColaboracion', () => {
    test('agrega la colaboración a la lista', () => {
      const proyecto = new Proyecto(datosProyecto());
      const colaboracion = { id: 1 };

      proyecto.cargarColaboracion(colaboracion);

      expect(proyecto.colaboraciones).toEqual([colaboracion]);
    });

    test('conserva el orden de carga al agregar varias colaboraciones', () => {
      const proyecto = new Proyecto(datosProyecto());
      const primera = { id: 1 };
      const segunda = { id: 2 };

      proyecto.cargarColaboracion(primera);
      proyecto.cargarColaboracion(segunda);

      expect(proyecto.colaboraciones).toEqual([primera, segunda]);
    });
  });

  describe('estaFinalizado', () => {
    test('devuelve false para un proyecto recién creado', () => {
      const proyecto = new Proyecto(datosProyecto());

      expect(proyecto.estaFinalizado()).toBe(false);
    });

    test('devuelve true si se crea directamente con estado FINALIZADO (ej: datos de seed)', () => {
      const proyecto = new Proyecto(datosProyecto({ estado: Estado.FINALIZADO }));

      expect(proyecto.estaFinalizado()).toBe(true);
    });
  });
});
