import { describe, expect, test } from '@jest/globals';
import {
  emailDisponibleQuerySchema,
  registroSchema,
  loginSchema,
} from '../../src/schemas/auth.schema.js';

const registroColaboradora = (extra = {}) => ({
  tipo: 'COLABORADORA',
  email: 'ana@mail.com',
  password: 'unaClaveSegura',
  colaboradora: { nickname: 'anadev' },
  ...extra,
});

const registroColectivo = (extra = {}) => ({
  tipo: 'COLECTIVO',
  email: 'equipo@comedor.org',
  password: 'unaClaveSegura',
  colectivo: { nombre: 'Comedor', descripcion: 'Comedor infantil', tipoColectivo: 'ONG' },
  ...extra,
});

const camposConError = (schema, datos) =>
  schema.safeParse(datos).error.issues.map((issue) => issue.path.join('.'));

describe('registroSchema', () => {
  test('acepta el registro de una colaboradora y aplica los defaults de su perfil', () => {
    const datos = registroSchema.parse(registroColaboradora());

    expect(datos.colaboradora.nickname).toBe('anadev');
    expect(datos.colaboradora.aceptaMensajesInternos).toBe(false);
  });

  test('acepta el registro de un colectivo', () => {
    expect(registroSchema.parse(registroColectivo()).colectivo.nombre).toBe('Comedor');
  });

  test('normaliza el email: sin espacios y en minúsculas', () => {
    expect(registroSchema.parse(registroColaboradora({ email: '  Ana@Mail.COM ' })).email).toBe(
      'ana@mail.com'
    );
  });

  test('rechaza un email inválido', () => {
    expect(camposConError(registroSchema, registroColaboradora({ email: 'ana' }))).toEqual([
      'email',
    ]);
  });

  test('rechaza una contraseña de menos de 8 caracteres', () => {
    expect(camposConError(registroSchema, registroColaboradora({ password: '1234567' }))).toEqual([
      'password',
    ]);
  });

  test('no permite registrarse como ADMIN', () => {
    expect(registroSchema.safeParse(registroColaboradora({ tipo: 'ADMIN' })).success).toBe(false);
  });

  test('sin tipo no se puede registrar', () => {
    expect(registroSchema.safeParse(registroColaboradora({ tipo: undefined })).success).toBe(false);
  });

  test('valida el perfil con las reglas de la colaboradora (nickname o nombre y apellido)', () => {
    expect(
      camposConError(registroSchema, registroColaboradora({ colaboradora: { nombre: 'Ana' } }))
    ).toEqual(['colaboradora.nickname']);
  });

  test('exige el perfil que corresponde al tipo', () => {
    expect(
      registroSchema.safeParse(registroColectivo({ colectivo: undefined, colaboradora: {} }))
        .success
    ).toBe(false);
  });

  test('rechaza campos desconocidos, como intentar elegir el rol', () => {
    expect(registroSchema.safeParse(registroColaboradora({ rol: 'ADMIN' })).success).toBe(false);
  });
});

describe('loginSchema', () => {
  test('acepta email y contraseña y normaliza el email', () => {
    expect(loginSchema.parse({ email: 'ANA@mail.com', password: 'x' })).toEqual({
      email: 'ana@mail.com',
      password: 'x',
    });
  });

  test('exige los dos campos', () => {
    expect(camposConError(loginSchema, {}).sort()).toEqual(['email', 'password']);
  });
});

describe('emailDisponibleQuerySchema', () => {
  test('normaliza el email como el registro', () => {
    expect(emailDisponibleQuerySchema.parse({ email: '  ANA@mail.com ' })).toEqual({
      email: 'ana@mail.com',
    });
  });

  test.each([
    {},
    { email: 'ana' },
    { email: ['a@mail.com', 'b@mail.com'] },
    { email: 'a@mail.com', otro: '1' },
  ])('rechaza %j', (query) => {
    expect(emailDisponibleQuerySchema.safeParse(query).success).toBe(false);
  });
});
