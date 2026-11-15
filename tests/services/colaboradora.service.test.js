import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/colaboradora.repository.js', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/repositories/colaboracion.repository.js', () => ({
  findByColaboradora: jest.fn(),
  findParticipacionesDeColaboradoras: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/habilidad.service.js', () => ({
  obtenerPorIds: jest.fn(),
}));

const colaboradorasRepo = await import('../../src/repositories/colaboradora.repository.js');
const habilidadService = await import('../../src/services/habilidad.service.js');
const colaboracionesRepo = await import('../../src/repositories/colaboracion.repository.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');

const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { MedioDeContacto } = await import('../../src/domain/colaboradora/medio-de-contacto.js');
const { TipoMedioDeContacto } =
  await import('../../src/domain/colaboradora/tipo-medio-de-contacto.js');

const { Colaboracion } = await import('../../src/domain/colaboracion/colaboracion.js');
const { Proyecto } = await import('../../src/domain/proyecto/proyecto.js');
const { OrigenBaja } = await import('../../src/domain/colaboracion/estado-colaboracion.js');

const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');
const { SinIdentificacionError } = await import('../../src/errors/SinIdentificacionError.js');
const { SinPermisoError } = await import('../../src/errors/SinPermisoError.js');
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
  colaboracionesRepo.findParticipacionesDeColaboradoras.mockResolvedValue([]);
  colaboracionesRepo.findByColaboradora.mockResolvedValue([]);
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

// --- Contacto e historial ---

const COLECTIVO_ID = 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b000000';
const OTRO_COLECTIVO_ID = 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b111111';

// Una colaboración de la colaboradora en un proyecto del colectivo indicado, llevada al estado pedido
const colaboracionEn = (colectivoId, estado, extra = {}, estadoDelProyecto = undefined) => {
  const perfil = { id: 'perfil-1', descripcion: 'Frontend' };
  const colaboracion = new Colaboracion({
    proyecto: new Proyecto({
      id: `p-${colectivoId}`,
      titulo: 'Sitio web',
      colectivoId,
      perfiles: [perfil],
      estado: estadoDelProyecto,
    }),
    perfil,
    colaboradora: crearColaboradora(),
    ...extra,
  });
  if (estado !== 'PENDIENTE') colaboracion.aceptar();
  if (estado === 'FINALIZADA') colaboracion.finalizar({ origen: OrigenBaja.COLECTIVO });
  return colaboracion;
};

const sesionDelColectivo = (colectivoId = COLECTIVO_ID) => ({
  id: 'u-colectivo',
  rol: 'COLECTIVO',
  colectivoId,
  colaboradoraId: null,
});
const sesionDeLaColaboradora = (colaboradoraId = COLABORADORA_ID) => ({
  id: 'u-colaboradora',
  rol: 'COLABORADORA',
  colectivoId: null,
  colaboradoraId,
});

describe('obtenerContacto', () => {
  const contacto = (usuario) => colaboradoraService.obtenerContacto(COLABORADORA_ID, usuario);

  test('la propia colaboradora ve su contacto', async () => {
    dadaLaColaboradora(crearColaboradora());

    const colaboradora = await contacto(sesionDeLaColaboradora());

    expect(colaboradora.mediosDeContacto.map((m) => m.valor)).toEqual([
      'ana@mail.com',
      '+5491123324212',
    ]);
  });

  test('otra colaboradora recibe SinPermisoError', async () => {
    dadaLaColaboradora(crearColaboradora());

    await expect(contacto(sesionDeLaColaboradora('otra-colaboradora'))).rejects.toThrow(
      SinPermisoError
    );
  });

  test('el colectivo con una colaboración aceptada ve el contacto', async () => {
    dadaLaColaboradora(crearColaboradora());
    colaboracionesRepo.findByColaboradora.mockResolvedValue([
      colaboracionEn(COLECTIVO_ID, 'ACEPTADA'),
    ]);

    await expect(contacto(sesionDelColectivo())).resolves.toBeInstanceOf(Colaboradora);
    expect(colaboracionesRepo.findByColaboradora).toHaveBeenCalledWith(COLABORADORA_ID);
  });

  test.each([
    ['solo tiene una postulación pendiente', [colaboracionEn(COLECTIVO_ID, 'PENDIENTE')]],
    ['la colaboración terminó (FINALIZADA)', [colaboracionEn(COLECTIVO_ID, 'FINALIZADA')]],
    [
      'la aceptada es de un proyecto de otro colectivo',
      [colaboracionEn(OTRO_COLECTIVO_ID, 'ACEPTADA')],
    ],
    ['no tiene ninguna colaboración con ella', []],
    [
      'la aceptada quedó abierta en un proyecto ya finalizado (cierre a medias)',
      [colaboracionEn(COLECTIVO_ID, 'ACEPTADA', {}, 'FINALIZADO')],
    ],
  ])('un colectivo recibe SinPermisoError si %s', async (_caso, colaboraciones) => {
    dadaLaColaboradora(crearColaboradora());
    colaboracionesRepo.findByColaboradora.mockResolvedValue(colaboraciones);

    await expect(contacto(sesionDelColectivo())).rejects.toThrow(SinPermisoError);
  });

  test('un admin recibe SinPermisoError', async () => {
    dadaLaColaboradora(crearColaboradora());

    await expect(
      contacto({ id: 'u-admin', rol: 'ADMIN', colectivoId: null, colaboradoraId: null })
    ).rejects.toThrow(SinPermisoError);
  });

  test('si la colaboradora no existe es NotFoundError, antes que el permiso', async () => {
    colaboradorasRepo.findById.mockResolvedValue(null);

    await expect(contacto(sesionDeLaColaboradora('otra-colaboradora'))).rejects.toThrow(
      NotFoundError
    );
  });
});

describe('obtenerColaboradoraConColaboraciones', () => {
  test('carga su historial público y deja afuera las anónimas', async () => {
    dadaLaColaboradora(crearColaboradora());
    const publica = colaboracionEn(COLECTIVO_ID, 'ACEPTADA');
    const terminada = colaboracionEn(OTRO_COLECTIVO_ID, 'FINALIZADA');
    const anonima = colaboracionEn(COLECTIVO_ID, 'ACEPTADA', { anonima: true });
    colaboracionesRepo.findParticipacionesDeColaboradoras.mockResolvedValue([
      publica,
      terminada,
      anonima,
    ]);

    const colaboradora =
      await colaboradoraService.obtenerColaboradoraConColaboraciones(COLABORADORA_ID);

    expect(colaboradora.colaboraciones).toEqual([publica, terminada]);
    expect(colaboracionesRepo.findParticipacionesDeColaboradoras).toHaveBeenCalledWith([
      COLABORADORA_ID,
    ]);
  });

  test('falla con NotFoundError si no existe', async () => {
    colaboradorasRepo.findById.mockResolvedValue(null);

    await expect(
      colaboradoraService.obtenerColaboradoraConColaboraciones(COLABORADORA_ID)
    ).rejects.toThrow(NotFoundError);
  });
});
