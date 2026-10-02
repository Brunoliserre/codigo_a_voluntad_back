import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/colaboracion.repository.js', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/proyecto.service.js', () => ({
  obtenerProyecto: jest.fn(),
  guardar: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colaboradora.service.js', () => ({
  obtenerColaboradora: jest.fn(),
  guardar: jest.fn(),
}));

const colaboracionesRepo = await import('../../src/repositories/colaboracion.repository.js');
const proyectoService = await import('../../src/services/proyecto.service.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');
const colaboracionService = await import('../../src/services/colaboracion.service.js');

const { ProyectoFinalizadoError } = await import('../../src/errors/ProyectoFinalizadoError.js');
const { HabilidadIncompatibleError } = await import(
  '../../src/errors/HabilidadIncompatibleError.js'
);

const react = { id: 1, codigo: 'desarrollo_web_react' };
const python = { id: 2, codigo: 'desarrollo_python' };

const proyectoFalso = (extra = {}) => ({
  id: 10,
  habilidades: [react],
  colaboraciones: [],
  estaFinalizado: () => false,
  cargarColaboracion: jest.fn(),
  ...extra,
});

const colaboradoraFalsa = (habilidades = [react]) => ({
  id: 20,
  habilidades,
  colaboraciones: [],
  cargarColaboracion: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  colaboracionesRepo.save.mockImplementation((c) => Promise.resolve(c));
  proyectoService.guardar.mockResolvedValue(undefined);
  colaboradoraService.guardar.mockResolvedValue(undefined);
});

describe('crearColaboracion', () => {
  test('crea la colaboración cuando hay una habilidad en común', async () => {
    proyectoService.obtenerProyecto.mockResolvedValue(proyectoFalso());
    colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradoraFalsa());

    const colaboracion = await colaboracionService.crearColaboracion({
      proyectoId: 10,
      colaboradoraId: 20,
    });

    expect(colaboracionesRepo.save).toHaveBeenCalledWith(colaboracion);
  });

  test('rechaza si el proyecto está finalizado y no guarda nada', async () => {
    proyectoService.obtenerProyecto.mockResolvedValue(
      proyectoFalso({ estaFinalizado: () => true })
    );
    colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradoraFalsa());

    await expect(
      colaboracionService.crearColaboracion({ proyectoId: 10, colaboradoraId: 20 })
    ).rejects.toThrow(ProyectoFinalizadoError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si no comparte ninguna habilidad requerida', async () => {
    proyectoService.obtenerProyecto.mockResolvedValue(proyectoFalso());
    colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradoraFalsa([python]));

    await expect(
      colaboracionService.crearColaboracion({ proyectoId: 10, colaboradoraId: 20 })
    ).rejects.toThrow(HabilidadIncompatibleError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('informa primero el proyecto si no existen ni el proyecto ni la colaboradora', async () => {
    proyectoService.obtenerProyecto.mockRejectedValue(new Error('No existe el proyecto'));
    colaboradoraService.obtenerColaboradora.mockRejectedValue(
      new Error('No existe la colaboradora')
    );

    await expect(
      colaboracionService.crearColaboracion({ proyectoId: 99, colaboradoraId: 99 })
    ).rejects.toThrow('No existe el proyecto');
  });
});