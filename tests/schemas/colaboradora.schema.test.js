import { describe, expect, test } from '@jest/globals';
import {
  actualizarColaboradoraSchema,
  buscarColaboradorasQuerySchema,
  crearColaboradoraSchema,
  LARGO_MAXIMO,
} from '../../src/schemas/colaboradora.schema.js';

const MENSAJE_IDENTIFICACION = 'Se requiere al menos un nickname o un nombre y apellido';

const ID_A = '507f1f77-bcf8-46cd-a799-439011000000';
const ID_B = '507f191e-810c-4197-a29d-e860ea000000';

const datosColaboradora = (extra = {}) => ({
  nickname: 'superDev123',
  mediosDeContacto: [{ tipo: 'EMAIL', valor: 'superdev@mail.com' }],
  habilidadIds: [ID_A],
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
      aceptaMensajesInternos: false,
      aceptaNotificacionesExternas: false,
    });
  });

  test('acepta una colaboradora con nombre y apellido en lugar de nickname', () => {
    const datos = datosColaboradora({ nickname: undefined, nombre: 'Ana', apellido: 'Pérez' });

    const colaboradora = crearColaboradoraSchema.parse(datos);

    expect(colaboradora.nombre).toBe('Ana');
    expect(colaboradora.apellido).toBe('Pérez');
  });

  test('acepta todos los campos opcionales', () => {
    const datos = datosColaboradora({
      nombre: 'Ana',
      apellido: 'Pérez',
      cuentaGithub: 'anaperez',
      cuentaGitlab: 'anaperez',
      presentacion: 'Backend con ganas de colaborar',
      pronombres: [{ pronombre: 'ELLA' }, { pronombre: 'OTRO', otroPronombre: 'Xe' }],
      mediosDeContacto: [
        { tipo: 'EMAIL', valor: 'ana@mail.com' },
        { tipo: 'WHATSAPP', valor: '1122334455' },
      ],
      habilidadIds: [ID_A, ID_B],
      aceptaMensajesInternos: true,
      aceptaNotificacionesExternas: true,
      medioPreferido: 'WHATSAPP',
    });

    expect(crearColaboradoraSchema.parse(datos)).toEqual(datos);
  });

  test('si se omiten, pronombres, medios de contacto y habilidadIds quedan como listas vacías', () => {
    const colaboradora = crearColaboradoraSchema.parse({ nickname: 'superDev123' });

    expect(colaboradora.pronombres).toEqual([]);
    expect(colaboradora.mediosDeContacto).toEqual([]);
    expect(colaboradora.habilidadIds).toEqual([]);
  });

  test('por defecto no acepta mensajes internos', () => {
    expect(crearColaboradoraSchema.parse(datosColaboradora()).aceptaMensajesInternos).toBe(false);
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

  test('informa el error de la regla entre campos cuando no hay identificación', () => {
    expect(erroresDe({})).toEqual([['nickname', MENSAJE_IDENTIFICACION]]);
  });

  test('falla si aceptaMensajesInternos no es un booleano', () => {
    expect(erroresDe(datosColaboradora({ aceptaMensajesInternos: 'si' }))).toEqual([
      ['aceptaMensajesInternos', 'Debe ser verdadero o falso'],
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

  test('falla si el tipo de un medio de contacto no existe y lista los válidos', () => {
    expect(
      erroresDe(datosColaboradora({ mediosDeContacto: [{ tipo: 'PALOMA', valor: 'x' }] }))
    ).toEqual([['mediosDeContacto.0.tipo', 'Debe ser uno de: EMAIL, WHATSAPP, SMS']]);
  });

  test('falla si falta el valor de un medio de contacto', () => {
    expect(erroresDe(datosColaboradora({ mediosDeContacto: [{ tipo: 'EMAIL' }] }))).toEqual([
      ['mediosDeContacto.0.valor', 'Es obligatorio'],
    ]);
  });

  test('falla si el valor de un medio de contacto está vacío', () => {
    expect(
      erroresDe(datosColaboradora({ mediosDeContacto: [{ tipo: 'EMAIL', valor: '  ' }] }))
    ).toEqual([['mediosDeContacto.0.valor', 'No puede estar vacío']]);
  });

  test('informa la posición del medio de contacto que tiene el error', () => {
    const datos = datosColaboradora({
      mediosDeContacto: [
        { tipo: 'EMAIL', valor: 'ana@mail.com' },
        { tipo: 'SMS', valor: '' },
      ],
    });

    expect(erroresDe(datos)).toEqual([['mediosDeContacto.1.valor', 'No puede estar vacío']]);
  });

  test('rechaza dos medios de contacto del mismo tipo y señala el repetido', () => {
    const datos = datosColaboradora({
      mediosDeContacto: [
        { tipo: 'EMAIL', valor: 'ana@mail.com' },
        { tipo: 'WHATSAPP', valor: '+5491123324212' },
        { tipo: 'EMAIL', valor: 'otra@mail.com' },
      ],
    });

    expect(erroresDe(datos)).toEqual([
      [
        'mediosDeContacto.2.tipo',
        'Ya hay un medio de contacto de tipo EMAIL: se admite uno por tipo',
      ],
    ]);
  });

  test('acepta un medio de cada tipo', () => {
    const mediosDeContacto = [
      { tipo: 'EMAIL', valor: 'ana@mail.com' },
      { tipo: 'WHATSAPP', valor: '+5491123324212' },
      { tipo: 'SMS', valor: '+5491100000000' },
    ];

    expect(
      crearColaboradoraSchema.parse(datosColaboradora({ mediosDeContacto })).mediosDeContacto
    ).toEqual(mediosDeContacto);
  });

  test('rechaza campos no declarados dentro de un medio de contacto', () => {
    const resultado = crearColaboradoraSchema.safeParse(
      datosColaboradora({ mediosDeContacto: [{ tipo: 'EMAIL', valor: 'x', extra: true }] })
    );

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].path).toEqual(['mediosDeContacto', 0]);
    expect(resultado.error.issues[0].keys).toEqual(['extra']);
  });

  test('falla si un id de habilidadIds no es válido', () => {
    expect(erroresDe(datosColaboradora({ habilidadIds: ['1'] }))).toEqual([
      ['habilidadIds.0', 'Debe ser un id válido'],
    ]);
  });

  test('falla si habilidadIds tiene ids repetidos', () => {
    expect(erroresDe(datosColaboradora({ habilidadIds: [ID_A, ID_A] }))).toEqual([
      ['habilidadIds', 'No puede tener ids repetidos'],
    ]);
  });

  test('rechaza una clave mal escrita como "habilidades" en lugar de habilidadIds', () => {
    const resultado = crearColaboradoraSchema.safeParse(datosColaboradora({ habilidades: [ID_A] }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['habilidades']);
  });

  test('rechaza el campo viejo datoContacto', () => {
    const resultado = crearColaboradoraSchema.safeParse(
      datosColaboradora({ datoContacto: 'superdev@mail.com' })
    );

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['datoContacto']);
  });
});

const MENSAJE_TELEFONO =
  'Debe ser un número de teléfono: solo dígitos, espacios, guiones, paréntesis y un + al principio';
const MENSAJE_DIGITOS = 'Debe tener entre 8 y 15 dígitos, con el código de área';
const conMedio = (tipo, valor) => datosColaboradora({ mediosDeContacto: [{ tipo, valor }] });

describe('formato de los medios de contacto', () => {
  test.each([
    ['WHATSAPP', '+5491123324212'],
    ['WHATSAPP', '+54 9 11 2332-4212'],
    ['SMS', '(011) 4555-1234'],
    ['SMS', '1123324212'],
    ['SMS', '12345678'],
    ['WHATSAPP', '123456789012345'],
  ])('acepta un %s escrito como %s', (tipo, valor) => {
    expect(crearColaboradoraSchema.safeParse(conMedio(tipo, valor)).success).toBe(true);
  });

  test.each([
    ['letras', '11 2332 abcd'],
    ['una extensión', '4555-1234 int. 3'],
    ['un + en el medio', '11+23324212'],
    ['un email', 'ana@mail.com'],
  ])('rechaza un teléfono con %s', (_caso, valor) => {
    expect(erroresDe(conMedio('WHATSAPP', valor))).toEqual([
      ['mediosDeContacto.0.valor', MENSAJE_TELEFONO],
    ]);
  });

  test.each([
    ['menos de 8 dígitos', '4555-123'],
    ['más de 15 dígitos', '+54 9 11 2332-4212-9999'],
  ])('rechaza un SMS con %s', (_caso, valor) => {
    expect(erroresDe(conMedio('SMS', valor))).toEqual([
      ['mediosDeContacto.0.valor', MENSAJE_DIGITOS],
    ]);
  });

  test.each(['ana', 'ana@', 'ana@mail', '+5491123324212'])('rechaza el email %s', (valor) => {
    expect(erroresDe(conMedio('EMAIL', valor))).toEqual([
      ['mediosDeContacto.0.valor', 'Debe ser un email válido'],
    ]);
  });

  test('no suma el error de formato cuando el valor está vacío', () => {
    expect(erroresDe(conMedio('SMS', '  '))).toEqual([
      ['mediosDeContacto.0.valor', 'No puede estar vacío'],
    ]);
  });

  test('al editar también revisa el formato', () => {
    const resultado = actualizarColaboradoraSchema.safeParse({
      mediosDeContacto: [{ tipo: 'SMS', valor: 'llamame' }],
    });

    expect(resultado.error.issues[0].message).toBe(MENSAJE_TELEFONO);
  });
});

describe('cuentas de GitHub y GitLab', () => {
  test.each(['anaperez', 'ana-perez', 'A1', 'a'.repeat(39)])(
    'acepta el usuario de GitHub %s',
    (cuenta) => {
      expect(
        crearColaboradoraSchema.safeParse(datosColaboradora({ cuentaGithub: cuenta })).success
      ).toBe(true);
    }
  );

  test.each([
    'https://github.com/anaperez',
    'github.com/anaperez',
    '-ana',
    'ana-',
    'ana--perez',
    'ana.perez',
    'ana perez',
    'a'.repeat(40),
  ])('rechaza %s como usuario de GitHub', (cuenta) => {
    expect(erroresDe(datosColaboradora({ cuentaGithub: cuenta }))).toEqual([
      ['cuentaGithub', 'Debe ser un nombre de usuario de GitHub, no una dirección'],
    ]);
  });

  test.each(['anaperez', 'ana.perez', 'ana_perez', '_ana', 'ana-gl'])(
    'acepta el usuario de GitLab %s',
    (cuenta) => {
      expect(
        crearColaboradoraSchema.safeParse(datosColaboradora({ cuentaGitlab: cuenta })).success
      ).toBe(true);
    }
  );

  test.each(['https://gitlab.com/anaperez', '.ana', 'ana.', 'ana/perez'])(
    'rechaza %s como usuario de GitLab',
    (cuenta) => {
      expect(erroresDe(datosColaboradora({ cuentaGitlab: cuenta }))).toEqual([
        ['cuentaGitlab', 'Debe ser un nombre de usuario de GitLab, no una dirección'],
      ]);
    }
  );

  test('al editar también revisa el formato y sigue aceptando null para borrarla', () => {
    expect(actualizarColaboradoraSchema.safeParse({ cuentaGithub: 'github.com/ana' }).success).toBe(
      false
    );
    expect(actualizarColaboradoraSchema.parse({ cuentaGithub: null })).toEqual({
      cuentaGithub: null,
    });
  });
});

describe('largos máximos', () => {
  test.each(['nickname', 'nombre', 'apellido', 'presentacion'])(
    '%s acepta hasta su máximo',
    (campo) => {
      const datos = datosColaboradora({
        nombre: 'Ana',
        apellido: 'Pérez',
        [campo]: 'a'.repeat(LARGO_MAXIMO[campo]),
      });

      expect(crearColaboradoraSchema.safeParse(datos).success).toBe(true);
    }
  );

  test.each(['nickname', 'nombre', 'apellido', 'presentacion'])(
    '%s rechaza un caracter de más',
    (campo) => {
      const largo = LARGO_MAXIMO[campo];
      const datos = datosColaboradora({
        nombre: 'Ana',
        apellido: 'Pérez',
        [campo]: 'a'.repeat(largo + 1),
      });

      expect(erroresDe(datos)).toEqual([[campo, `Debe tener como máximo ${largo} caracteres`]]);
    }
  );

  test('cuenta el largo después de recortar los espacios', () => {
    const nickname = `  ${'a'.repeat(LARGO_MAXIMO.nickname)}  `;

    expect(crearColaboradoraSchema.safeParse(datosColaboradora({ nickname })).success).toBe(true);
  });

  test('limita el pronombre escrito a mano', () => {
    const pronombres = [
      { pronombre: 'OTRO', otroPronombre: 'a'.repeat(LARGO_MAXIMO.otroPronombre + 1) },
    ];

    expect(erroresDe(datosColaboradora({ pronombres }))).toEqual([
      [
        'pronombres.0.otroPronombre',
        `Debe tener como máximo ${LARGO_MAXIMO.otroPronombre} caracteres`,
      ],
    ]);
  });

  test('al editar también limita los textos', () => {
    const resultado = actualizarColaboradoraSchema.safeParse({ presentacion: 'a'.repeat(1001) });

    expect(resultado.error.issues[0].path).toEqual(['presentacion']);
  });
});

describe('notificaciones externas al registrarse', () => {
  const MSJ_SIN_INTERNOS = 'Para aceptar notificaciones externas hay que aceptar mensajes internos';
  const MSJ_SIN_MEDIOS =
    'Para aceptar notificaciones externas hay que registrar al menos un medio de contacto';

  test('por defecto no acepta notificaciones externas y no tiene medio preferido', () => {
    const colaboradora = crearColaboradoraSchema.parse(datosColaboradora());

    expect(colaboradora.aceptaNotificacionesExternas).toBe(false);
    expect(colaboradora.medioPreferido).toBeUndefined();
  });

  test('acepta notificaciones externas con mensajes internos, un medio y su tipo preferido', () => {
    const datos = datosColaboradora({
      aceptaMensajesInternos: true,
      aceptaNotificacionesExternas: true,
      medioPreferido: 'EMAIL',
    });

    const colaboradora = crearColaboradoraSchema.parse(datos);

    expect(colaboradora.aceptaNotificacionesExternas).toBe(true);
    expect(colaboradora.medioPreferido).toBe('EMAIL');
  });

  test('rechaza aceptar notificaciones externas sin aceptar mensajes internos', () => {
    const datos = datosColaboradora({ aceptaNotificacionesExternas: true });

    expect(erroresDe(datos)).toEqual([['aceptaNotificacionesExternas', MSJ_SIN_INTERNOS]]);
  });

  test('rechaza aceptar notificaciones externas sin medios de contacto', () => {
    const datos = datosColaboradora({
      aceptaMensajesInternos: true,
      aceptaNotificacionesExternas: true,
      mediosDeContacto: [],
    });

    expect(erroresDe(datos)).toEqual([['aceptaNotificacionesExternas', MSJ_SIN_MEDIOS]]);
  });

  test('informa los dos problemas juntos si faltan tanto los internos como los medios', () => {
    const datos = datosColaboradora({ aceptaNotificacionesExternas: true, mediosDeContacto: [] });

    expect(erroresDe(datos)).toEqual([
      ['aceptaNotificacionesExternas', MSJ_SIN_INTERNOS],
      ['aceptaNotificacionesExternas', MSJ_SIN_MEDIOS],
    ]);
  });

  test('rechaza un medio preferido de un tipo que no tiene registrado', () => {
    const datos = datosColaboradora({ medioPreferido: 'SMS' });

    expect(erroresDe(datos)).toEqual([
      ['medioPreferido', 'Debe ser un tipo de medio de contacto registrado'],
    ]);
  });

  test('rechaza un medio preferido que no es un tipo de medio', () => {
    const datos = datosColaboradora({ medioPreferido: 'PALOMA_MENSAJERA' });

    expect(erroresDe(datos)[0][0]).toBe('medioPreferido');
  });

  test('rechaza un consentimiento que no es booleano', () => {
    const datos = datosColaboradora({ aceptaNotificacionesExternas: 'si' });

    expect(erroresDe(datos)[0]).toEqual([
      'aceptaNotificacionesExternas',
      'Debe ser verdadero o falso',
    ]);
  });
});

describe('actualizarColaboradoraSchema', () => {
  test.each([
    { aceptaMensajesInternos: true },
    { aceptaMensajesInternos: false },
    { aceptaNotificacionesExternas: true },
    { medioPreferido: 'WHATSAPP' },
    { medioPreferido: null },
    { aceptaMensajesInternos: true, aceptaNotificacionesExternas: true, medioPreferido: 'SMS' },
  ])('acepta %j', (cambios) => {
    expect(actualizarColaboradoraSchema.parse(cambios)).toEqual(cambios);
  });

  test('al editar también rechaza dos medios de contacto del mismo tipo', () => {
    const resultado = actualizarColaboradoraSchema.safeParse({
      mediosDeContacto: [
        { tipo: 'SMS', valor: '+5491100000000' },
        { tipo: 'SMS', valor: '+5491100000001' },
      ],
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].path).toEqual(['mediosDeContacto', 1, 'tipo']);
  });

  test('rechaza un body vacío', () => {
    const resultado = actualizarColaboradoraSchema.safeParse({});

    expect(resultado.error.issues[0].message).toBe('Se debe indicar al menos un campo');
  });

  test.each([
    { nickname: 'otra' },
    { nickname: null },
    { nombre: 'Ana', apellido: 'Pérez' },
    { cuentaGithub: null, cuentaGitlab: 'ana-gl', presentacion: null },
    { mediosDeContacto: [] },
    { mediosDeContacto: [{ tipo: 'SMS', valor: '+5491100000000' }] },
    { pronombres: [] },
    { pronombres: [{ pronombre: 'OTRO', otroPronombre: 'elle' }] },
    { habilidadIds: [] },
    { habilidadIds: ['6ac8368e-b9e0-4b81-a2ef-ccffff000000'] },
  ])('acepta los datos del perfil %j', (cambios) => {
    expect(actualizarColaboradoraSchema.parse(cambios)).toEqual(cambios);
  });

  test('recorta los espacios de los textos', () => {
    expect(actualizarColaboradoraSchema.parse({ nickname: '  ana  ' }).nickname).toBe('ana');
  });

  test('rechaza un campo que no está declarado', () => {
    const resultado = actualizarColaboradoraSchema.safeParse({ email: 'ana@mail.com' });

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['email']);
  });

  test.each([
    { aceptaMensajesInternos: 'si' },
    { aceptaNotificacionesExternas: 1 },
    { medioPreferido: 'PALOMA_MENSAJERA' },
    { medioPreferido: 7 },
    { nickname: '   ' },
    { presentacion: 3 },
    { mediosDeContacto: 'ana@mail.com' },
    { mediosDeContacto: [{ tipo: 'FAX', valor: '123' }] },
    { mediosDeContacto: [{ tipo: 'EMAIL' }] },
    { mediosDeContacto: null },
    { pronombres: [{ pronombre: 'ELLO' }] },
    { habilidadIds: ['no-es-un-id'] },
    {
      habilidadIds: [
        '6ac8368e-b9e0-4b81-a2ef-ccffff000000',
        '6ac8368e-b9e0-4b81-a2ef-ccffff000000',
      ],
    },
  ])('rechaza el valor inválido %j', (cambios) => {
    expect(actualizarColaboradoraSchema.safeParse(cambios).success).toBe(false);
  });
});

describe('buscarColaboradorasQuerySchema: q', () => {
  test('recorta el texto', () => {
    expect(buscarColaboradorasQuerySchema.parse({ q: '  comedor  ' }).q).toBe('comedor');
  });

  test.each([
    ['vacío', ''],
    ['con solo espacios', '   '],
    ['de más de 100 caracteres', 'a'.repeat(101)],
  ])('rechaza un texto %s', (_caso, q) => {
    expect(buscarColaboradorasQuerySchema.safeParse({ q }).success).toBe(false);
  });

  test('acepta 100 caracteres', () => {
    expect(buscarColaboradorasQuerySchema.safeParse({ q: 'a'.repeat(100) }).success).toBe(true);
  });
});
