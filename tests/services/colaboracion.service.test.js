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

const { Proyecto } = await import('../../src/domain/proyecto/proyecto.js');
const { Perfil } = await import('../../src/domain/perfil/perfil.js');
const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { Habilidad } = await import('../../src/domain/habilidad/habilidad.js');
const { Estado } = await import('../../src/domain/proyecto/estado.js');

const { ReferenciaInexistenteError } =
  await import('../../src/errors/ReferenciaInexistenteError.js');
const { ProyectoFinalizadoError } = await import('../../src/errors/ProyectoFinalizadoError.js');
const { HabilidadIncompatibleError } =
  await import('../../src/errors/HabilidadIncompatibleError.js');

const PROYECTO_ID = '507f1f77-bcf8-46cd-a799-439011000000';
const PERFIL_ID = '507f191e-810c-4197-a29d-e860ea000000';
const COLABORADORA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';
const OTRO_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

const react = new Habilidad({ titulo: 'React', codigo: 'desarrollo_web_react' });
const python = new Habilidad({ titulo: 'Python', codigo: 'desarrollo_python' });

const crearPerfil = (habilidadesRequeridas = [react]) =>
  new Perfil({
    id: PERFIL_ID,
    descripcion: 'Frontend',
    habilidadesRequeridas,
    habilidadesOpcionales: [],
  });

const crearProyecto = ({ perfiles = [crearPerfil()], estado = Estado.ACTIVO } = {}) =>
  new Proyecto({
    id: PROYECTO_ID,
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    estado,
    perfiles,
  });

const crearColaboradora = (habilidades = [react]) =>
  new Colaboradora({ id: COLABORADORA_ID, nombre: 'Ana', apellido: 'Pérez', habilidades });

const dadoQueExisten = (proyecto, colaboradora) => {
  proyectoService.obtenerProyecto.mockResolvedValue(proyecto);
  colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradora);
};

const crear = (extra = {}) =>
  colaboracionService.crearColaboracion({
    proyectoId: PROYECTO_ID,
    perfilId: PERFIL_ID,
    colaboradoraId: COLABORADORA_ID,
    ...extra,
  });

beforeEach(() => {
  jest.clearAllMocks();
  colaboracionesRepo.save.mockImplementation((c) => Promise.resolve(c));
  proyectoService.guardar.mockResolvedValue(undefined);
  colaboradoraService.guardar.mockResolvedValue(undefined);
});

describe('crearColaboracion', () => {
  test('crea la colaboración cuando la colaboradora cubre el perfil', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    const colaboracion = await crear();

    expect(colaboracionesRepo.save).toHaveBeenCalledTimes(1);
    expect(colaboracion.perfil.id).toBe(PERFIL_ID);
    expect(colaboracion.anonima).toBe(false);
  });

  test('crea la colaboración como anónima cuando se pide', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    expect((await crear({ anonima: true })).anonima).toBe(true);
  });

  test('rechaza si el perfil no pertenece al proyecto y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    await expect(crear({ perfilId: OTRO_ID })).rejects.toThrow(ReferenciaInexistenteError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si el proyecto está finalizado y no guarda nada', async () => {
    dadoQueExisten(crearProyecto({ estado: Estado.FINALIZADO }), crearColaboradora());

    await expect(crear()).rejects.toThrow(ProyectoFinalizadoError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si la colaboradora no cubre el perfil y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora([python]));

    await expect(crear()).rejects.toThrow(HabilidadIncompatibleError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('informa primero el proyecto si no existen ni el proyecto ni la colaboradora', async () => {
    proyectoService.obtenerProyecto.mockRejectedValue(new Error('No existe el proyecto'));
    colaboradoraService.obtenerColaboradora.mockRejectedValue(
      new Error('No existe la colaboradora')
    );

    await expect(crear()).rejects.toThrow('No existe el proyecto');
  });
});
