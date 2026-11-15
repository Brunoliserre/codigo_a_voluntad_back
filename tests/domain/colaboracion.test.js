import { describe, expect, test } from '@jest/globals';
import { Colaboracion } from '../../src/domain/colaboracion/colaboracion.js';
import {
  EstadoColaboracion,
  OrigenBaja,
} from '../../src/domain/colaboracion/estado-colaboracion.js';
import { EstadoColaboracionInvalidoError } from '../../src/errors/EstadoColaboracionInvalidoError.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';

const proyecto = new Proyecto({ id: 1, titulo: 'Sitio web institucional' });
const perfil = { id: 1, descripcion: 'Tester' };
const colaboradora = { id: 1, nickname: 'superDev123' };

const nuevaColaboracion = (extra = {}) =>
  new Colaboracion({ proyecto, perfil, colaboradora, ...extra });

describe('Colaboracion', () => {
  test('guarda el proyecto, el perfil y la colaboradora indicados', () => {
    const colaboracion = nuevaColaboracion();

    expect(colaboracion.proyecto).toBe(proyecto);
    expect(colaboracion.perfil).toBe(perfil);
    expect(colaboracion.colaboradora).toBe(colaboradora);
  });

  test('es pública por defecto', () => {
    expect(nuevaColaboracion().anonima).toBe(false);
  });

  test('puede registrarse como anónima', () => {
    expect(nuevaColaboracion({ anonima: true }).anonima).toBe(true);
  });

  test('conserva la fecha de inicio indicada (ej: datos de seed)', () => {
    const fechaInicio = new Date('2026-03-01');

    expect(nuevaColaboracion({ fechaInicio }).fechaInicio).toBe(fechaInicio);
  });

  describe('postulación', () => {
    test('nace pendiente, con la fecha de postulación y sin inicio ni fin', () => {
      const colaboracion = nuevaColaboracion();

      expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
      expect(colaboracion.fechaPostulacion).toBeInstanceOf(Date);
      expect(colaboracion.fechaInicio).toBeNull();
      expect(colaboracion.fechaFin).toBeNull();
      expect(colaboracion.motivoBaja).toBeNull();
      expect(colaboracion.bajaPor).toBeNull();
    });

    test('una pendiente está activa pero no ocupa cupo ni da acceso al contacto', () => {
      const colaboracion = nuevaColaboracion();

      expect(colaboracion.estaActiva()).toBe(true);
      expect(colaboracion.ocupaCupo()).toBe(false);
      expect(colaboracion.daAccesoAlContacto()).toBe(false);
      expect(colaboracion.impideNuevasPostulaciones()).toBe(false);
    });
  });

  describe('aceptar', () => {
    test('pasa a aceptada y registra cuándo empezó', () => {
      const colaboracion = nuevaColaboracion();
      const fecha = new Date('2026-11-10');

      colaboracion.aceptar(fecha);

      expect(colaboracion.estado).toBe(EstadoColaboracion.ACEPTADA);
      expect(colaboracion.fechaInicio).toBe(fecha);
    });

    test('una aceptada ocupa cupo y da acceso al contacto', () => {
      const colaboracion = nuevaColaboracion();

      colaboracion.aceptar();

      expect(colaboracion.estaActiva()).toBe(true);
      expect(colaboracion.ocupaCupo()).toBe(true);
      expect(colaboracion.daAccesoAlContacto()).toBe(true);
      expect(colaboracion.impideNuevasPostulaciones()).toBe(false);
    });
  });

  describe('rechazar', () => {
    test('pasa a rechazada, no comparte datos y registra el fin', () => {
      const colaboracion = nuevaColaboracion();
      const fecha = new Date('2026-11-10');

      colaboracion.rechazar(fecha);

      expect(colaboracion.estado).toBe(EstadoColaboracion.RECHAZADA);
      expect(colaboracion.fechaFin).toBe(fecha);
      expect(colaboracion.fechaInicio).toBeNull();
      expect(colaboracion.daAccesoAlContacto()).toBe(false);
      expect(colaboracion.estaActiva()).toBe(false);
    });

    test('una rechazada impide volver a postularse al proyecto', () => {
      const colaboracion = nuevaColaboracion();

      colaboracion.rechazar();

      expect(colaboracion.impideNuevasPostulaciones()).toBe(true);
    });
  });

  describe('cancelar', () => {
    test('pasa a cancelada y registra el fin', () => {
      const colaboracion = nuevaColaboracion();
      const fecha = new Date('2026-11-10');

      colaboracion.cancelar(fecha);

      expect(colaboracion.estado).toBe(EstadoColaboracion.CANCELADA);
      expect(colaboracion.fechaFin).toBe(fecha);
      expect(colaboracion.estaActiva()).toBe(false);
    });

    test('una cancelada no impide volver a postularse', () => {
      const colaboracion = nuevaColaboracion();

      colaboracion.cancelar();

      expect(colaboracion.impideNuevasPostulaciones()).toBe(false);
    });
  });

  describe('finalizar (baja)', () => {
    const aceptada = () => {
      const colaboracion = nuevaColaboracion();
      colaboracion.aceptar(new Date('2026-11-10'));
      return colaboracion;
    };

    test.each([OrigenBaja.COLECTIVO, OrigenBaja.COLABORADORA])(
      'una aceptada pasa a finalizada con la baja de %s',
      (origen) => {
        const colaboracion = aceptada();
        const fecha = new Date('2026-12-01');

        colaboracion.finalizar({ origen, motivo: 'Cambió de prioridades', fecha });

        expect(colaboracion.estado).toBe(EstadoColaboracion.FINALIZADA);
        expect(colaboracion.bajaPor).toBe(origen);
        expect(colaboracion.motivoBaja).toBe('Cambió de prioridades');
        expect(colaboracion.fechaFin).toBe(fecha);
      }
    );

    test('el motivo es opcional', () => {
      const colaboracion = aceptada();

      colaboracion.finalizar({ origen: OrigenBaja.COLABORADORA });

      expect(colaboracion.motivoBaja).toBeNull();
    });

    test('libera el cupo, quita el acceso al contacto e impide volver a postularse', () => {
      const colaboracion = aceptada();

      colaboracion.finalizar({ origen: OrigenBaja.COLECTIVO });

      expect(colaboracion.ocupaCupo()).toBe(false);
      expect(colaboracion.daAccesoAlContacto()).toBe(false);
      expect(colaboracion.estaActiva()).toBe(false);
      expect(colaboracion.impideNuevasPostulaciones()).toBe(true);
    });

    test('conserva la fecha de inicio para el historial', () => {
      const colaboracion = aceptada();

      colaboracion.finalizar({ origen: OrigenBaja.COLECTIVO });

      expect(colaboracion.fechaInicio).toEqual(new Date('2026-11-10'));
    });
  });

  describe('transiciones inválidas', () => {
    const enEstado = (estado) => {
      const colaboracion = nuevaColaboracion();
      if (estado === EstadoColaboracion.ACEPTADA) colaboracion.aceptar();
      if (estado === EstadoColaboracion.RECHAZADA) colaboracion.rechazar();
      if (estado === EstadoColaboracion.CANCELADA) colaboracion.cancelar();
      if (estado === EstadoColaboracion.FINALIZADA) {
        colaboracion.aceptar();
        colaboracion.finalizar({ origen: OrigenBaja.COLECTIVO });
      }
      return colaboracion;
    };

    const noPendientes = [
      EstadoColaboracion.ACEPTADA,
      EstadoColaboracion.RECHAZADA,
      EstadoColaboracion.CANCELADA,
      EstadoColaboracion.FINALIZADA,
    ];

    test.each(noPendientes)('solo una pendiente se puede aceptar, no una %s', (estado) => {
      expect(() => enEstado(estado).aceptar()).toThrow(EstadoColaboracionInvalidoError);
    });

    test.each(noPendientes)('solo una pendiente se puede rechazar, no una %s', (estado) => {
      expect(() => enEstado(estado).rechazar()).toThrow(EstadoColaboracionInvalidoError);
    });

    test.each(noPendientes)('solo una pendiente se puede cancelar, no una %s', (estado) => {
      expect(() => enEstado(estado).cancelar()).toThrow(EstadoColaboracionInvalidoError);
    });

    test.each([
      EstadoColaboracion.PENDIENTE,
      EstadoColaboracion.RECHAZADA,
      EstadoColaboracion.CANCELADA,
      EstadoColaboracion.FINALIZADA,
    ])('solo una aceptada se puede dar de baja, no una %s', (estado) => {
      expect(() => enEstado(estado).finalizar({ origen: OrigenBaja.COLECTIVO })).toThrow(
        EstadoColaboracionInvalidoError
      );
    });

    test('la baja es permanente: no se puede dar de baja dos veces', () => {
      const colaboracion = enEstado(EstadoColaboracion.FINALIZADA);

      expect(() => colaboracion.finalizar({ origen: OrigenBaja.COLABORADORA })).toThrow(
        'No se puede dar de baja una colaboración en estado FINALIZADA'
      );
    });

    test('una transición inválida no modifica la colaboración', () => {
      const colaboracion = enEstado(EstadoColaboracion.RECHAZADA);
      const fechaFin = colaboracion.fechaFin;

      expect(() => colaboracion.aceptar()).toThrow();

      expect(colaboracion.estado).toBe(EstadoColaboracion.RECHAZADA);
      expect(colaboracion.fechaInicio).toBeNull();
      expect(colaboracion.fechaFin).toBe(fechaFin);
    });

    test('el error informa un 409', () => {
      const error = new EstadoColaboracionInvalidoError('aceptar', EstadoColaboracion.ACEPTADA);

      expect(error.statusCode).toBe(409);
    });
  });

  describe('cierre por fin del proyecto', () => {
    const fecha = new Date('2026-11-13T12:00:00.000Z');

    test('una aceptada queda FINALIZADA, con la fecha y bajaPor CIERRE_DEL_PROYECTO', () => {
      const colaboracion = nuevaColaboracion();
      colaboracion.aceptar();

      colaboracion.cerrarPorFinDelProyecto(fecha);

      expect(colaboracion.estado).toBe(EstadoColaboracion.FINALIZADA);
      expect(colaboracion.fechaFin).toBe(fecha);
      expect(colaboracion.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
      expect(colaboracion.motivoBaja).toBeNull();
    });

    test('la aceptada cerrada sigue figurando como participación', () => {
      const colaboracion = nuevaColaboracion();
      colaboracion.aceptar();

      colaboracion.cerrarPorFinDelProyecto(fecha);

      expect(colaboracion.esParticipacion()).toBe(true);
    });

    test('una pendiente queda CANCELADA (no RECHAZADA) y dice que la cerró el proyecto', () => {
      const colaboracion = nuevaColaboracion();

      colaboracion.cerrarPorFinDelProyecto(fecha);

      expect(colaboracion.estado).toBe(EstadoColaboracion.CANCELADA);
      expect(colaboracion.fechaFin).toBe(fecha);
      expect(colaboracion.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
    });

    test.each([
      ['rechazada', (c) => c.rechazar()],
      ['cancelada', (c) => c.cancelar()],
      [
        'finalizada',
        (c) => {
          c.aceptar();
          c.finalizar({ origen: OrigenBaja.COLABORADORA });
        },
      ],
    ])('una %s ya cerrada no se puede volver a cerrar', (_estado, llevar) => {
      const colaboracion = nuevaColaboracion();
      llevar(colaboracion);

      expect(() => colaboracion.cerrarPorFinDelProyecto(fecha)).toThrow(
        EstadoColaboracionInvalidoError
      );
    });
  });

  describe('identidad ante el colectivo', () => {
    test.each(['pendiente', 'rechazada', 'cancelada'])(
      'una %s no anónima ya revela la identidad: la persona eligió mostrarse',
      (estado) => {
        const colaboracion = nuevaColaboracion();
        if (estado === 'rechazada') colaboracion.rechazar();
        if (estado === 'cancelada') colaboracion.cancelar();

        expect(colaboracion.revelaIdentidadAlColectivo()).toBe(true);
      }
    );

    test.each([
      ['pendiente', () => {}, false],
      ['rechazada', (c) => c.rechazar(), false],
      ['cancelada', (c) => c.cancelar(), false],
      ['aceptada', (c) => c.aceptar(), true],
      [
        'finalizada',
        (c) => {
          c.aceptar();
          c.finalizar({ origen: OrigenBaja.COLABORADORA });
        },
        true,
      ],
    ])('una anónima %s revela la identidad: %s', (_estado, llevar, revela) => {
      const colaboracion = nuevaColaboracion({ anonima: true });
      llevar(colaboracion);

      expect(colaboracion.revelaIdentidadAlColectivo()).toBe(revela);
    });
  });

  describe('acceso al contacto según el colectivo', () => {
    const delColectivo = (colectivoId, estado) =>
      new Colaboracion({
        proyecto: new Proyecto({ id: 1, titulo: 'Sitio web institucional', colectivoId, estado }),
        perfil,
        colaboradora,
      });

    test('una aceptada da acceso al colectivo dueño del proyecto', () => {
      const colaboracion = delColectivo('c1');
      colaboracion.aceptar();

      expect(colaboracion.daAccesoAlContactoA('c1')).toBe(true);
    });

    test('pero no a otro colectivo', () => {
      const colaboracion = delColectivo('c1');
      colaboracion.aceptar();

      expect(colaboracion.daAccesoAlContactoA('c2')).toBe(false);
    });

    test('una pendiente todavía no da acceso, ni siquiera al dueño', () => {
      expect(delColectivo('c1').daAccesoAlContactoA('c1')).toBe(false);
    });

    test('una aceptada en un proyecto finalizado ya no da acceso, aunque el cierre no la haya cerrado', () => {
      const colaboracion = delColectivo('c1', 'FINALIZADO');
      colaboracion.aceptar();

      expect(colaboracion.daAccesoAlContacto()).toBe(false);
      expect(colaboracion.daAccesoAlContactoA('c1')).toBe(false);
    });

    test('una finalizada ya no da acceso', () => {
      const colaboracion = delColectivo('c1');
      colaboracion.aceptar();
      colaboracion.finalizar({ origen: OrigenBaja.COLECTIVO });

      expect(colaboracion.daAccesoAlContactoA('c1')).toBe(false);
    });
  });

  describe('qué figura públicamente', () => {
    // Lleva una colaboración nueva al estado indicado por el camino válido
    const enEstado = (estado, extra = {}) => {
      const colaboracion = nuevaColaboracion(extra);
      if (estado === EstadoColaboracion.ACEPTADA) colaboracion.aceptar();
      if (estado === EstadoColaboracion.RECHAZADA) colaboracion.rechazar();
      if (estado === EstadoColaboracion.CANCELADA) colaboracion.cancelar();
      if (estado === EstadoColaboracion.FINALIZADA) {
        colaboracion.aceptar();
        colaboracion.finalizar({ origen: OrigenBaja.COLABORADORA });
      }
      return colaboracion;
    };

    test.each([
      [EstadoColaboracion.ACEPTADA, true],
      [EstadoColaboracion.FINALIZADA, true],
      [EstadoColaboracion.PENDIENTE, false],
      [EstadoColaboracion.RECHAZADA, false],
      [EstadoColaboracion.CANCELADA, false],
    ])('una %s es participación: %s', (estado, esperado) => {
      expect(enEstado(estado).esParticipacion()).toBe(esperado);
    });

    test('una participación anónima no figura en el perfil de la colaboradora', () => {
      expect(
        enEstado(EstadoColaboracion.ACEPTADA, { anonima: true }).figuraEnElPerfilDeLaColaboradora()
      ).toBe(false);
    });

    test('una participación pública sí figura en el perfil', () => {
      expect(enEstado(EstadoColaboracion.FINALIZADA).figuraEnElPerfilDeLaColaboradora()).toBe(true);
    });

    test('una postulación pendiente no figura en el perfil aunque no sea anónima', () => {
      expect(enEstado(EstadoColaboracion.PENDIENTE).figuraEnElPerfilDeLaColaboradora()).toBe(false);
    });
  });

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const colaboracion = nuevaColaboracion();

      expect(colaboracion.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(nuevaColaboracion().id).not.toBe(nuevaColaboracion().id);
    });
  });
});
