import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// El cron real no corre en los tests: se captura la función que se le programa
let programada = null;
const cronFalso = {
  validate: (expresion) => expresion !== 'esto no es un cron',
  schedule: jest.fn((expresion, funcion) => {
    programada = { expresion, funcion };
    return { stop: jest.fn() };
  }),
};
jest.unstable_mockModule('node-cron', () => ({ default: cronFalso }));

jest.unstable_mockModule('../../src/services/proyecto.service.js', () => ({
  repararCierresAMedias: jest.fn(),
}));

const proyectoService = await import('../../src/services/proyecto.service.js');
const job = await import('../../src/jobs/reparar-cierres.js');

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  delete process.env.REPARAR_CIERRES_CRON;
  programada = null;
  proyectoService.repararCierresAMedias.mockResolvedValue({ reparados: [], fallidos: [] });
});

describe('iniciar', () => {
  test('repara una vez al arrancar y programa el cron, por defecto cada 10 minutos', () => {
    job.iniciar();

    expect(proyectoService.repararCierresAMedias).toHaveBeenCalledTimes(1);
    expect(programada.expresion).toBe('*/10 * * * *');
    expect(programada.funcion).toBe(job.reparar);
  });

  test('toma la expresión de REPARAR_CIERRES_CRON', () => {
    process.env.REPARAR_CIERRES_CRON = '0 * * * *';

    job.iniciar();

    expect(programada.expresion).toBe('0 * * * *');
  });

  test('una expresión inválida es un error al arrancar', () => {
    process.env.REPARAR_CIERRES_CRON = 'esto no es un cron';

    expect(() => job.iniciar()).toThrow(/REPARAR_CIERRES_CRON/);
    expect(cronFalso.schedule).not.toHaveBeenCalled();
  });
});

describe('reparar', () => {
  test('informa los proyectos reparados', async () => {
    proyectoService.repararCierresAMedias.mockResolvedValue({ reparados: ['p1'], fallidos: [] });

    await job.reparar();

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('p1'));
  });

  test('informa los que fallaron, sin lanzar', async () => {
    proyectoService.repararCierresAMedias.mockResolvedValue({
      reparados: [],
      fallidos: [{ id: 'p1', error: new Error('Mongo no responde') }],
    });

    await expect(job.reparar()).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('p1'));
  });

  test('si la revisión entera falla, no lanza: lo intenta el próximo cron', async () => {
    proyectoService.repararCierresAMedias.mockRejectedValue(new Error('Mongo caído'));

    await expect(job.reparar()).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Mongo caído'));
  });
});
