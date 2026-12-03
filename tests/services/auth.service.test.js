import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/usuario.repository.js', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colaboradora.service.js', () => ({
  crearColaboradora: jest.fn(),
  eliminarColaboradora: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colectivo.service.js', () => ({
  crearColectivo: jest.fn(),
  eliminarColectivo: jest.fn(),
}));

const usuariosRepo = await import('../../src/repositories/usuario.repository.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');
const colectivoService = await import('../../src/services/colectivo.service.js');
const authService = await import('../../src/services/auth.service.js');
const { default: bcrypt } = await import('bcryptjs');
const { Usuario } = await import('../../src/domain/usuario/usuario.js');
const { Rol } = await import('../../src/domain/usuario/rol.js');
const { EmailEnUsoError } = await import('../../src/errors/EmailEnUsoError.js');
const { CredencialesInvalidasError } =
  await import('../../src/errors/CredencialesInvalidasError.js');
const { NoAutenticadoError } = await import('../../src/errors/NoAutenticadoError.js');

const PERFIL_ID = '65f0a1b2c3d4e5f607182930';

beforeEach(() => {
  jest.resetAllMocks();
  usuariosRepo.save.mockImplementation((u) => Promise.resolve(u));
  usuariosRepo.findByEmail.mockResolvedValue(null);
});

describe('registrar', () => {
  test('una colaboradora: crea el perfil y una cuenta vinculada a él', async () => {
    colaboradoraService.crearColaboradora.mockResolvedValue({ id: PERFIL_ID });

    const usuario = await authService.registrar({
      tipo: Rol.COLABORADORA,
      email: 'ana@mail.com',
      password: 'unaClaveSegura',
      colaboradora: { nickname: 'anadev' },
    });

    expect(colaboradoraService.crearColaboradora).toHaveBeenCalledWith({ nickname: 'anadev' });
    expect(usuario.rol).toBe(Rol.COLABORADORA);
    expect(usuario.colaboradoraId).toBe(PERFIL_ID);
    expect(usuario.colectivoId).toBeNull();
    expect(usuariosRepo.save).toHaveBeenCalledWith(usuario);
  });

  test('un colectivo: crea el perfil y una cuenta vinculada a él', async () => {
    colectivoService.crearColectivo.mockResolvedValue({ id: PERFIL_ID });
    const colectivo = { nombre: 'Comedor', descripcion: 'Comedor', tipoColectivo: 'ONG' };

    const usuario = await authService.registrar({
      tipo: Rol.COLECTIVO,
      email: 'equipo@comedor.org',
      password: 'unaClaveSegura',
      colectivo,
    });

    expect(colectivoService.crearColectivo).toHaveBeenCalledWith(colectivo);
    expect(usuario.rol).toBe(Rol.COLECTIVO);
    expect(usuario.colectivoId).toBe(PERFIL_ID);
  });

  test('guarda el hash y no la contraseña', async () => {
    colaboradoraService.crearColaboradora.mockResolvedValue({ id: PERFIL_ID });

    const usuario = await authService.registrar({
      tipo: Rol.COLABORADORA,
      email: 'ana@mail.com',
      password: 'unaClaveSegura',
      colaboradora: {},
    });

    expect(await bcrypt.compare('unaClaveSegura', usuario.passwordHash)).toBe(true);
    expect(JSON.stringify(usuario)).not.toContain('unaClaveSegura');
  });

  test('con un email ya registrado responde 409 sin crear el perfil', async () => {
    usuariosRepo.findByEmail.mockResolvedValue(new Usuario({ email: 'ana@mail.com' }));

    await expect(
      authService.registrar({
        tipo: Rol.COLABORADORA,
        email: 'ana@mail.com',
        password: 'unaClaveSegura',
        colaboradora: {},
      })
    ).rejects.toThrow(EmailEnUsoError);

    expect(colaboradoraService.crearColaboradora).not.toHaveBeenCalled();
    expect(usuariosRepo.save).not.toHaveBeenCalled();
  });

  describe('si la cuenta no se puede crear después de crear el perfil', () => {
    const registrarColaboradora = () =>
      authService.registrar({
        tipo: Rol.COLABORADORA,
        email: 'ana@mail.com',
        password: 'unaClaveSegura',
        colaboradora: {},
      });

    beforeEach(() => {
      colaboradoraService.crearColaboradora.mockResolvedValue({ id: PERFIL_ID });
      colaboradoraService.eliminarColaboradora.mockResolvedValue(undefined);
      colectivoService.eliminarColectivo.mockResolvedValue(undefined);
    });

    test('otro registro con el mismo email ganó la carrera: 409 y se borra el perfil', async () => {
      usuariosRepo.save.mockResolvedValue(null);

      await expect(registrarColaboradora()).rejects.toThrow(EmailEnUsoError);

      expect(colaboradoraService.eliminarColaboradora).toHaveBeenCalledWith(PERFIL_ID);
    });

    test('un colectivo: también se borra su perfil', async () => {
      colectivoService.crearColectivo.mockResolvedValue({ id: PERFIL_ID });
      usuariosRepo.save.mockResolvedValue(null);

      await expect(
        authService.registrar({
          tipo: Rol.COLECTIVO,
          email: 'equipo@colectivo.org',
          password: 'unaClaveSegura',
          colectivo: {},
        })
      ).rejects.toThrow(EmailEnUsoError);

      expect(colectivoService.eliminarColectivo).toHaveBeenCalledWith(PERFIL_ID);
    });

    test('cualquier otro error al guardar la cuenta también borra el perfil y se propaga', async () => {
      const falla = new Error('se cayó la base');
      usuariosRepo.save.mockRejectedValue(falla);

      await expect(registrarColaboradora()).rejects.toBe(falla);

      expect(colaboradoraService.eliminarColaboradora).toHaveBeenCalledWith(PERFIL_ID);
    });

    test('si además falla el borrado, se informa el error original', async () => {
      const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
      usuariosRepo.save.mockResolvedValue(null);
      colaboradoraService.eliminarColaboradora.mockRejectedValue(new Error('no se pudo borrar'));

      await expect(registrarColaboradora()).rejects.toThrow(EmailEnUsoError);

      expect(console.error).toHaveBeenCalled();
      silenciar.mockRestore();
    });
  });
});

describe('login', () => {
  const cuenta = async () =>
    new Usuario({
      email: 'ana@mail.com',
      passwordHash: await bcrypt.hash('unaClaveSegura', 4),
      rol: Rol.COLABORADORA,
      colaboradoraId: PERFIL_ID,
    });

  test('con la contraseña correcta devuelve el usuario', async () => {
    const usuario = await cuenta();
    usuariosRepo.findByEmail.mockResolvedValue(usuario);

    expect(await authService.login({ email: 'ana@mail.com', password: 'unaClaveSegura' })).toBe(
      usuario
    );
  });

  test('con la contraseña incorrecta responde 401', async () => {
    usuariosRepo.findByEmail.mockResolvedValue(await cuenta());

    await expect(authService.login({ email: 'ana@mail.com', password: 'otra' })).rejects.toThrow(
      CredencialesInvalidasError
    );
  });

  test('con un email inexistente responde el mismo 401', async () => {
    const error = await authService
      .login({ email: 'nadie@mail.com', password: 'unaClaveSegura' })
      .catch((e) => e);

    expect(error).toBeInstanceOf(CredencialesInvalidasError);
    expect(error.message).toBe('Email o contraseña incorrectos');
  });
});

describe('emailDisponible', () => {
  test('sin una cuenta con ese email, está disponible', async () => {
    expect(await authService.emailDisponible('ana@mail.com')).toBe(true);
    expect(usuariosRepo.findByEmail).toHaveBeenCalledWith('ana@mail.com');
  });

  test('con una cuenta con ese email, no está disponible', async () => {
    usuariosRepo.findByEmail.mockResolvedValue(new Usuario({ email: 'ana@mail.com' }));

    expect(await authService.emailDisponible('ana@mail.com')).toBe(false);
  });
});

describe('obtenerUsuario', () => {
  test('devuelve la cuenta', async () => {
    const usuario = new Usuario({ email: 'ana@mail.com', rol: Rol.COLABORADORA });
    usuariosRepo.findById.mockResolvedValue(usuario);

    expect(await authService.obtenerUsuario(usuario.id)).toBe(usuario);
  });

  test('si la cuenta ya no existe responde 401, aunque el token sea válido', async () => {
    await expect(authService.obtenerUsuario('no-existe')).rejects.toThrow(NoAutenticadoError);
  });
});
