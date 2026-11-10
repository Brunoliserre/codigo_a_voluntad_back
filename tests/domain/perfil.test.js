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
});
