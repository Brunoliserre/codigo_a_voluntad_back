import { describe, expect, it } from '@jest/globals';
import { Perfil } from '../../src/domain/perfil/perfil.js';
import { Habilidad } from '../../src/domain/habilidad/habilidad.js';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';
import { Compromiso } from '../../src/domain/compromiso/compromiso.js';

const habilidad = (codigo) => new Habilidad({ titulo: codigo, codigo, descripcion: '' });

const react = habilidad('react');
const node = habilidad('node');
const python = habilidad('python');

const crearPerfil = (habilidadesRequeridas, habilidadesOpcionales = []) =>
  new Perfil({
    descripcion: 'Desarrolladora',
    habilidadesRequeridas,
    habilidadesOpcionales,
  });

const crearColaboradora = (habilidades) =>
  new Colaboradora({ nombre: 'Ana', apellido: 'Pérez', habilidades });

describe('Perfil', () => {
  describe('cupo', () => {
    it('sin cupo no tiene límite', () => {
      const perfil = crearPerfil([react]);

      expect(perfil.cupo).toBeNull();
      expect(perfil.tieneCupoDisponible(1000)).toBe(true);
    });

    it('hay cupo mientras las aceptadas no lo alcancen', () => {
      const perfil = new Perfil({ descripcion: 'Dev', cupo: 2 });

      expect(perfil.tieneCupoDisponible(0)).toBe(true);
      expect(perfil.tieneCupoDisponible(1)).toBe(true);
    });

    it('no hay cupo cuando las aceptadas lo alcanzan o lo superan', () => {
      const perfil = new Perfil({ descripcion: 'Dev', cupo: 2 });

      expect(perfil.tieneCupoDisponible(2)).toBe(false);
      expect(perfil.tieneCupoDisponible(3)).toBe(false);
    });

    it('se puede cambiar y quitar', () => {
      const perfil = new Perfil({ descripcion: 'Dev', cupo: 2 });

      perfil.cambiarCupo(4);
      expect(perfil.cupo).toBe(4);

      perfil.cambiarCupo(null);
      expect(perfil.cupo).toBeNull();
    });
  });

  describe('esCubiertoPor', () => {
    it('lo cubre una colaboradora que tiene la habilidad requerida', () => {
      const perfil = crearPerfil([react]);

      expect(perfil.esCubiertoPor(crearColaboradora([react]))).toBe(true);
    });

    it('no lo cubre una colaboradora que no tiene ninguna de las requeridas', () => {
      const perfil = crearPerfil([react]);

      expect(perfil.esCubiertoPor(crearColaboradora([python]))).toBe(false);
    });

    it('lo cubre una colaboradora que tiene una de las varias requeridas', () => {
      const perfil = crearPerfil([react, node]);

      expect(perfil.esCubiertoPor(crearColaboradora([node]))).toBe(true);
    });

    it('no lo cubre una colaboradora que solo tiene las opcionales', () => {
      const perfil = crearPerfil([react], [python]);

      expect(perfil.esCubiertoPor(crearColaboradora([python]))).toBe(false);
    });

    it('no lo cubre una colaboradora sin habilidades', () => {
      const perfil = crearPerfil([react]);

      expect(perfil.esCubiertoPor(crearColaboradora([]))).toBe(false);
    });
  });

  describe('cambios', () => {
    it('cambiarDescripcion reemplaza la descripción', () => {
      const perfil = crearPerfil([react]);

      perfil.cambiarDescripcion('Tester');

      expect(perfil.descripcion).toBe('Tester');
    });

    it('cambiarCompromiso reemplaza el compromiso', () => {
      const perfil = crearPerfil([react]);
      const compromiso = new Compromiso({ unidad: 'HORAS_MENSUALES', cantidad: 5 });

      perfil.cambiarCompromiso(compromiso);

      expect(perfil.compromiso).toBe(compromiso);
    });

    it('cambiarModalidades reemplaza la lista de modalidades', () => {
      const perfil = crearPerfil([react]);

      perfil.cambiarModalidades(['CON_INCENTIVO']);

      expect(perfil.modalidades).toEqual(['CON_INCENTIVO']);
    });

    it('cambiarHabilidadesRequeridas cambia quién cubre el perfil', () => {
      const perfil = crearPerfil([react]);

      perfil.cambiarHabilidadesRequeridas([python]);

      expect(perfil.esCubiertoPor(crearColaboradora([python]))).toBe(true);
      expect(perfil.esCubiertoPor(crearColaboradora([react]))).toBe(false);
    });

    it('cambiarHabilidadesOpcionales reemplaza las opcionales sin tocar las requeridas', () => {
      const perfil = crearPerfil([react], [node]);

      perfil.cambiarHabilidadesOpcionales([]);

      expect(perfil.habilidadesOpcionales).toEqual([]);
      expect(perfil.habilidadesRequeridas).toEqual([react]);
    });
  });

  describe('búsqueda', () => {
    const HOY = new Date('2026-11-10T12:00:00Z');
    const HASTA = new Date('2026-12-31T23:59:59Z');
    const OTRA = new Date('2027-06-30T23:59:59Z');
    const conBusqueda = (busquedaAbierta, busquedaHasta = null) =>
      new Perfil({ descripcion: 'Backend', busquedaAbierta, busquedaHasta });

    it('nace con la búsqueda abierta y sin fecha de cierre', () => {
      const perfil = new Perfil({ descripcion: 'Backend' });

      expect(perfil.busquedaAbierta).toBe(true);
      expect(perfil.busquedaHasta).toBeNull();
    });

    it('acepta postulaciones con la búsqueda abierta y sin fecha de cierre', () => {
      expect(conBusqueda(true).aceptaPostulaciones(HOY)).toBe(true);
    });

    it('no acepta postulaciones con la búsqueda cerrada', () => {
      expect(conBusqueda(false).aceptaPostulaciones(HOY)).toBe(false);
    });

    it('acepta postulaciones hasta la fecha de cierre inclusive', () => {
      const perfil = conBusqueda(true, HOY);

      expect(perfil.aceptaPostulaciones(HOY)).toBe(true);
      expect(perfil.aceptaPostulaciones(new Date('2026-11-10T11:00:00Z'))).toBe(true);
    });

    it('no acepta postulaciones después de la fecha de cierre', () => {
      const perfil = conBusqueda(true, HOY);

      expect(perfil.aceptaPostulaciones(new Date('2026-11-10T12:00:01Z'))).toBe(false);
    });

    it('cerrar la búsqueda conserva la fecha de cierre', () => {
      const perfil = conBusqueda(true, HASTA);

      perfil.cerrarBusqueda();

      expect(perfil.busquedaAbierta).toBe(false);
      expect(perfil.busquedaHasta).toEqual(HASTA);
    });

    it('abrir la búsqueda sin fecha quita la fecha de cierre anterior', () => {
      const perfil = conBusqueda(false, HASTA);

      perfil.abrirBusqueda();

      expect(perfil.busquedaAbierta).toBe(true);
      expect(perfil.busquedaHasta).toBeNull();
    });

    it('abrir la búsqueda con fecha la fija como nuevo cierre', () => {
      const perfil = conBusqueda(false);

      perfil.abrirBusqueda(HASTA);

      expect(perfil.busquedaAbierta).toBe(true);
      expect(perfil.busquedaHasta).toEqual(HASTA);
    });

    describe('cambiarBusqueda', () => {
      it('cerrar conserva la fecha', () => {
        const perfil = conBusqueda(true, HASTA);

        perfil.cambiarBusqueda({ abierta: false });

        expect(perfil.busquedaAbierta).toBe(false);
        expect(perfil.busquedaHasta).toEqual(HASTA);
      });

      it('reabrir sin fecha conserva la guardada', () => {
        const perfil = conBusqueda(false, HASTA);

        perfil.cambiarBusqueda({ abierta: true });

        expect(perfil.busquedaAbierta).toBe(true);
        expect(perfil.busquedaHasta).toEqual(HASTA);
      });

      it('reabrir con hasta en null la deja sin fecha', () => {
        const perfil = conBusqueda(false, HASTA);

        perfil.cambiarBusqueda({ abierta: true, hasta: null });

        expect(perfil.busquedaAbierta).toBe(true);
        expect(perfil.busquedaHasta).toBeNull();
      });

      it('cambiar solo la fecha no abre una búsqueda cerrada', () => {
        const perfil = conBusqueda(false, HASTA);

        perfil.cambiarBusqueda({ hasta: OTRA });

        expect(perfil.busquedaAbierta).toBe(false);
        expect(perfil.busquedaHasta).toEqual(OTRA);
      });

      it('cambiar solo la fecha de una abierta la deja abierta', () => {
        const perfil = conBusqueda(true, HASTA);

        perfil.cambiarBusqueda({ hasta: OTRA });

        expect(perfil.busquedaAbierta).toBe(true);
        expect(perfil.busquedaHasta).toEqual(OTRA);
      });
    });

    describe('busquedaVencida', () => {
      it.each([
        ['abierta con la fecha pasada', true, new Date('2026-11-09T00:00:00Z'), true],
        ['abierta con la fecha justo hoy', true, HOY, false],
        ['abierta con la fecha por venir', true, new Date('2026-12-31T00:00:00Z'), false],
        ['abierta sin fecha', true, null, false],
        ['cerrada con la fecha pasada', false, new Date('2026-11-09T00:00:00Z'), false],
      ])('%s', (_caso, abierta, hasta, esperado) => {
        expect(conBusqueda(abierta, hasta).busquedaVencida(HOY)).toBe(esperado);
      });
    });
  });
});
