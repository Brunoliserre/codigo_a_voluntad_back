import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/colaboradora.repository.js', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/habilidad.service.js', () => ({
  obtenerPorIds: jest.fn(),
}));

const colaboradorasRepo = await import('../../src/repositories/colaboradora.repository.js');
const habilidadService = await import('../../src/services/habilidad.service.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');

const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { MedioDeContacto } = await import('../../src/domain/colaboradora/medio-de-contacto.js');
const { TipoMedioDeContacto } =
  await import('../../src/domain/colaboradora/tipo-medio-de-contacto.js');

const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');
const { SinIdentificacionError } = await import('../../src/errors/SinIdentificacionError.js');
const { ConsentimientoInconsistenteError } =
  await import('../../src/errors/ConsentimientoInconsistenteError.js');
const { SinMediosDeContactoError } = await import('../../src/errors/SinMediosDeContactoError.js');
const { MedioPreferidoNoRegistradoError } =
  await import('../../src/errors/MedioPreferidoNoRegistradoError.js');

const { EMAIL, WHATSAPP, SMS } = TipoMedioDeContacto;

const COLABORADORA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';

const medio = (tipo, valor) => new MedioDeContacto({ tipo, valor });

const crearColaboradora = (extra = {}) =>
  new Colaboradora({
    id: COLABORADORA_ID,
    nickname: 'ana',
    mediosDeContacto: [medio(EMAIL, 'ana@mail.com'), medio(WHATSAPP, '+5491123324212')],
    ...extra,
  });

const dadaLaColaboradora = (colaboradora) =>
  colaboradorasRepo.findById.mockResolvedValue(colaboradora);

const actualizar = (cambios) =>
  colaboradoraService.actualizarColaboradora(COLABORADORA_ID, cambios);

beforeEach(() => {
  jest.resetAllMocks();
  colaboradorasRepo.save.mockImplementation((c) => Promise.resolve(c));
});

describe('actualizarColaboradora: preferencias', () => {
  test('activa los mensajes internos y guarda', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({ aceptaMensajesInternos: true });

    expect(colaboradora.aceptaMensajesInternos).toBe(true);
    expect(colaboradorasRepo.save).toHaveBeenCalledTimes(1);
  });

  test('activa las notificaciones externas si acepta lo interno y tiene medios', async () => {
    dadaLaColaboradora(crearColaboradora({ aceptaMensajesInternos: true }));

    const colaboradora = await actualizar({ aceptaNotificacionesExternas: true });

    expect(colaboradora.aceptaNotificacionesExternas).toBe(true);
    expect(colaboradorasRepo.save).toHaveBeenCalledTimes(1);
  });

  test('puede aceptar lo interno y lo externo en el mismo pedido', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({
      aceptaMensajesInternos: true,
      aceptaNotificacionesExternas: true,
    });

    expect(colaboradora.aceptaMensajesInternos).toBe(true);
    expect(colaboradora.aceptaNotificacionesExternas).toBe(true);
  });

  test('rechaza activar lo externo sin aceptar lo interno y no guarda nada', async () => {
    dadaLaColaboradora(crearColaboradora({ aceptaMensajesInternos: false }));

    await expect(actualizar({ aceptaNotificacionesExternas: true })).rejects.toThrow(
      ConsentimientoInconsistenteError
    );

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza retirar lo interno mientras lo externo sigue activo', async () => {
    dadaLaColaboradora(
      crearColaboradora({ aceptaMensajesInternos: true, aceptaNotificacionesExternas: true })
    );

    await expect(actualizar({ aceptaMensajesInternos: false })).rejects.toThrow(
      ConsentimientoInconsistenteError
    );

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('permite retirar lo interno y lo externo en el mismo pedido', async () => {
    dadaLaColaboradora(
      crearColaboradora({ aceptaMensajesInternos: true, aceptaNotificacionesExternas: true })
    );

    const colaboradora = await actualizar({
      aceptaMensajesInternos: false,
      aceptaNotificacionesExternas: false,
    });

    expect(colaboradora.aceptaMensajesInternos).toBe(false);
    expect(colaboradora.aceptaNotificacionesExternas).toBe(false);
    expect(colaboradorasRepo.save).toHaveBeenCalledTimes(1);
  });

  test('rechaza activar lo externo sin medios de contacto y no guarda nada', async () => {
    dadaLaColaboradora(crearColaboradora({ aceptaMensajesInternos: true, mediosDeContacto: [] }));

    await expect(actualizar({ aceptaNotificacionesExternas: true })).rejects.toThrow(
      SinMediosDeContactoError
    );

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('asigna un medio preferido de un tipo registrado', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({ medioPreferido: WHATSAPP });

    expect(colaboradora.medioPreferido).toBe(WHATSAPP);
    expect(colaboradorasRepo.save).toHaveBeenCalledTimes(1);
  });

  test('rechaza un medio preferido de un tipo no registrado y no guarda nada', async () => {
    dadaLaColaboradora(crearColaboradora());

    await expect(actualizar({ medioPreferido: SMS })).rejects.toThrow(
      MedioPreferidoNoRegistradoError
    );

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('con null borra el medio preferido', async () => {
    dadaLaColaboradora(crearColaboradora({ medioPreferido: EMAIL }));

    const colaboradora = await actualizar({ medioPreferido: null });

    expect(colaboradora.medioPreferido).toBeNull();
  });

  test('no pisa los campos que no se enviaron', async () => {
    dadaLaColaboradora(
      crearColaboradora({
        aceptaMensajesInternos: true,
        aceptaNotificacionesExternas: true,
        medioPreferido: EMAIL,
      })
    );

    const colaboradora = await actualizar({ medioPreferido: WHATSAPP });

    expect(colaboradora.aceptaMensajesInternos).toBe(true);
    expect(colaboradora.aceptaNotificacionesExternas).toBe(true);
    expect(colaboradora.medioPreferido).toBe(WHATSAPP);
  });

  test('falla con NotFoundError si la colaboradora no existe y no guarda nada', async () => {
    colaboradorasRepo.findById.mockResolvedValue(null);

    await expect(actualizar({ aceptaMensajesInternos: true })).rejects.toThrow(NotFoundError);

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });
});

describe('actualizarColaboradora: datos del perfil', () => {
  test('cambia solo los datos enviados y con null borra', async () => {
    dadaLaColaboradora(crearColaboradora({ cuentaGithub: 'ana-gh', presentacion: 'Hola' }));

    const colaboradora = await actualizar({ presentacion: 'Backend', cuentaGithub: null });

    expect(colaboradora.presentacion).toBe('Backend');
    expect(colaboradora.cuentaGithub).toBeNull();
    expect(colaboradora.nickname).toBe('ana');
    expect(colaboradorasRepo.save).toHaveBeenCalledWith(colaboradora);
  });

  test('puede borrar el nickname si queda con nombre y apellido', async () => {
    dadaLaColaboradora(crearColaboradora({ nombre: 'Ana', apellido: 'Pérez' }));

    const colaboradora = await actualizar({ nickname: null });

    expect(colaboradora.nickname).toBeNull();
    expect(colaboradora.nombreVisible).toBe('Ana Pérez');
  });

  test.each([
    ['borrar el nickname sin nombre ni apellido', {}, { nickname: null }],
    ['borrar el nickname con solo el nombre', { nombre: 'Ana' }, { nickname: null }],
    [
      'borrar el apellido cuando no hay nickname',
      { nickname: null, nombre: 'Ana', apellido: 'Pérez' },
      { apellido: null },
    ],
  ])('falla con SinIdentificacionError al %s y no guarda', async (_caso, guardada, cambios) => {
    dadaLaColaboradora(crearColaboradora(guardada));

    await expect(actualizar(cambios)).rejects.toThrow(SinIdentificacionError);

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('reemplaza los medios de contacto enteros', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({
      mediosDeContacto: [{ tipo: SMS, valor: '+5491100000000' }],
    });

    expect(colaboradora.mediosDeContacto).toEqual([medio(SMS, '+5491100000000')]);
    expect(colaboradora.mediosDeContacto[0]).toBeInstanceOf(MedioDeContacto);
  });

  test('vaciar los medios con notificaciones externas activas falla', async () => {
    dadaLaColaboradora(
      crearColaboradora({ aceptaMensajesInternos: true, aceptaNotificacionesExternas: true })
    );

    await expect(actualizar({ mediosDeContacto: [] })).rejects.toThrow(SinMediosDeContactoError);

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('sacar el medio del tipo preferido falla en vez de borrar el preferido', async () => {
    dadaLaColaboradora(crearColaboradora({ medioPreferido: WHATSAPP }));

    await expect(
      actualizar({ mediosDeContacto: [{ tipo: EMAIL, valor: 'ana@mail.com' }] })
    ).rejects.toThrow(MedioPreferidoNoRegistradoError);

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });

  test('cambiar los medios y el preferido juntos se valida sobre el resultado', async () => {
    dadaLaColaboradora(crearColaboradora({ medioPreferido: WHATSAPP }));

    const colaboradora = await actualizar({
      mediosDeContacto: [{ tipo: EMAIL, valor: 'ana@mail.com' }],
      medioPreferido: EMAIL,
    });

    expect(colaboradora.medioPreferido).toBe(EMAIL);
  });

  test('reemplaza los pronombres', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({ pronombres: [{ pronombre: 'ELLA' }] });

    expect(colaboradora.pronombres.map((p) => p.pronombre)).toEqual(['ELLA']);
    expect(colaboradora.pronombres[0].esOtroPronombre()).toBe(false);
  });

  test('reemplaza las habilidades con las que resuelve el service de habilidades', async () => {
    const react = { id: 'h1', titulo: 'React' };
    habilidadService.obtenerPorIds.mockResolvedValue([react]);
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await actualizar({ habilidadIds: ['h1'] });

    expect(habilidadService.obtenerPorIds).toHaveBeenCalledWith(['h1']);
    expect(colaboradora.habilidades).toEqual([react]);
  });

  test('sin habilidadIds no consulta las habilidades', async () => {
    dadaLaColaboradora(crearColaboradora());

    await actualizar({ presentacion: 'Hola' });

    expect(habilidadService.obtenerPorIds).not.toHaveBeenCalled();
  });

  test('con habilidades inexistentes falla y no guarda', async () => {
    habilidadService.obtenerPorIds.mockRejectedValue(new DatosInvalidosError('No existen'));
    dadaLaColaboradora(crearColaboradora());

    await expect(actualizar({ habilidadIds: ['h9'] })).rejects.toThrow(DatosInvalidosError);

    expect(colaboradorasRepo.save).not.toHaveBeenCalled();
  });
});
