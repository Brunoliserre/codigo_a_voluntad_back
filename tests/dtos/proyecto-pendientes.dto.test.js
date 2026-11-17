import { describe, expect, test } from '@jest/globals';
import * as proyectoDTO from '../../src/dtos/proyecto.dto.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';

const crearProyecto = () =>
  new Proyecto({
    id: '507f191e-810c-4197-a29d-e860ea000000',
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    colectivoId: '507f1f77-bcf8-46cd-a799-439011000000',
  });

describe('pendientes en el proyecto', () => {
  test('sin cargar, la clave no existe', () => {
    expect(proyectoDTO.desde(crearProyecto())).not.toHaveProperty('pendientes');
  });

  test('cargada, informa el número, también si es 0', () => {
    const proyecto = crearProyecto();
    proyecto.cargarPendientes(0);
    expect(proyectoDTO.desde(proyecto).pendientes).toBe(0);

    proyecto.cargarPendientes(4);
    expect(proyectoDTO.desde(proyecto).pendientes).toBe(4);
  });
});
