import { describe, expect, test } from '@jest/globals';
import { crearColaboradoraSchema } from '../../src/schemas/colaboradora.schema.js';

const MENSAJE_IDENTIFICACION = 'Se requiere al menos un nickname o un nombre y apellido';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  datoContacto: 'superdev@mail.com',
  habilidadIds: [1],
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearColaboradoraSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearColaboradoraSchema', () => {
  test('acepta una colaboradora con nickname', () => {
    expect(crearColaboradoraSchema.parse(datosColaboradora())).toEqual({
      ...datosColaboradora(),
      pronombres: [],
    });
  });

  test('acepta una colaboradora con nombre y apellido en lugar de nickname', () => {
    const datos = datosColaboradora({ nickname: undefined, nombre: 'Ana', apellido: 'Pérez' });

    const colaboradora = crearColaboradoraSchema.parse(datos);

    expect(colaboradora.nombre).toBe('Ana');
    expect(colaboradora.apellido).toBe('Pérez');
  });

  test('acepta todos los campos opcionales y pronombres', () => {
    const datos = datosColaboradora({
      nombre: 'Ana',
      apellido: 'Pérez',
      cuentaGithub: 'anaperez',
      cuentaGitlab: 'anaperez',
      presentacion: 'Backend con ganas de colaborar',
      pronombres: [{ pronombre: 'ELLA' }, { pronombre: 'OTRO', otroPronombre: 'Xe' }],
    });

    expect(crearColaboradoraSchema.parse(datos)).toEqual(datos);
  });

  test('si se omiten, pronombres y habilidadIds quedan como listas vacías', () => {
    const colaboradora = crearColaboradoraSchema.parse({
      nickname: 'superDev123',
      datoContacto: 'superdev@mail.com',
    });

    expect(colaboradora.pronombres).toEqual([]);
    expect(colaboradora.habilidadIds).toEqual([]);
  });

  test('recorta los espacios de los textos', () => {
    const colaboradora = crearColaboradoraSchema.parse(datosColaboradora({ nickname: '  dev  ' }));

    expect(colaboradora.nickname).toBe('dev');
  });

  test('falla si no se indica ni nickname ni nombre y apellido', () => {
    expect(erroresDe(datosColaboradora({ nickname: undefined }))).toEqual([
      ['nickname', MENSAJE_IDENTIFICACION],
    ]);
  });

  test('falla si se indica el nombre pero no el apellido', () => {
    expect(erroresDe(datosColaboradora({ nickname: undefined, nombre: 'Ana' }))).toEqual([
      ['nickname', MENSAJE_IDENTIFICACION],
    ]);
  });

  test('falla si falta el dato de contacto', () => {
    expect(erroresDe(datosColaboradora({ datoContacto: undefined }))).toEqual([
      ['datoContacto', 'Es obligatorio'],
    ]);
  });

  test('falla si el dato de contacto está vacío', () => {
    expect(erroresDe(datosColaboradora({ datoContacto: '  ' }))).toEqual([
      ['datoContacto', 'No puede estar vacío'],
    ]);
  });

  test('informa juntos el error de campo y el de la regla entre campos', () => {
    expect(erroresDe({})).toEqual([
      ['datoContacto', 'Es obligatorio'],
      ['nickname', MENSAJE_IDENTIFICACION],
    ]);
  });

  test('falla si un pronombre no existe y lista los válidos', () => {
    expect(erroresDe(datosColaboradora({ pronombres: [{ pronombre: 'XX' }] }))).toEqual([
      ['pronombres.0.pronombre', 'Debe ser uno de: EL, ELLA, ELLE, OTRO'],
    ]);
  });

  test('rechaza campos no declarados dentro de un pronombre', () => {
    const resultado = crearColaboradoraSchema.safeParse(
      datosColaboradora({ pronombres: [{ pronombre: 'EL', extra: true }] })
    );

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].path).toEqual(['pronombres', 0]);
    expect(resultado.error.issues[0].keys).toEqual(['extra']);
  });

  test('falla si habilidadIds tiene ids repetidos', () => {
    expect(erroresDe(datosColaboradora({ habilidadIds: [1, 1] }))).toEqual([
      ['habilidadIds', 'No puede tener ids repetidos'],
    ]);
  });

  test('falla si un id de habilidadIds no es válido', () => {
    expect(erroresDe(datosColaboradora({ habilidadIds: ['1'] }))).toEqual([
      ['habilidadIds.0', 'Debe ser un número'],
    ]);
  });

  test('rechaza una clave mal escrita como "habilidades" en lugar de habilidadIds', () => {
    const resultado = crearColaboradoraSchema.safeParse(datosColaboradora({ habilidades: ['1'] }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['habilidades']);
  });
});
