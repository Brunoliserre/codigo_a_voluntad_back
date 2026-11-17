import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import app from '../../src/app.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

// Registro, login, /auth/yo y logout de punta a punta, con la cookie "token" (JWT) como la manejaría
// un navegador. Al final, el envío de mensajes con el remitente tomado del token.

let servidor;
let baseUrl;

beforeAll(async () => {
  await iniciarMongo();
  await new Promise((resolver) => {
    servidor = app.listen(0, resolver);
  });
  baseUrl = `http://localhost:${servidor.address().port}/api`;
});

afterAll(async () => {
  await new Promise((resolver) => servidor.close(resolver));
  await cerrarMongo();
});

beforeEach(limpiarColecciones);

const pedir = async (metodo, ruta, { body, cookie } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: metodo,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const texto = await respuesta.text();
  return {
    status: respuesta.status,
    cuerpo: texto ? JSON.parse(texto) : null,
    setCookie: respuesta.headers.get('set-cookie'),
  };
};

// "token=eyJ...; Path=/; HttpOnly; ..." -> "token=eyJ...", que es lo que el navegador reenvía
const cookieDe = (setCookie) => setCookie.split(';')[0];

const registrarColaboradora = (extra = {}) =>
  pedir('POST', '/auth/registro', {
    body: {
      tipo: 'COLABORADORA',
      email: 'ana@mail.com',
      password: 'unaClaveSegura',
      colaboradora: { nickname: 'anadev', aceptaMensajesInternos: true },
      ...extra,
    },
  });

const registrarColectivo = (email, nombre) =>
  pedir('POST', '/auth/registro', {
    body: {
      tipo: 'COLECTIVO',
      email,
      password: 'unaClaveSegura',
      colectivo: { nombre, descripcion: 'Un colectivo', tipoColectivo: 'ONG' },
    },
  });

describe('POST /auth/registro', () => {
  test('crea la cuenta y el perfil, y devuelve el JWT en una cookie httpOnly', async () => {
    const { status, cuerpo, setCookie } = await registrarColaboradora();

    expect(status).toBe(201);
    expect(cuerpo).toEqual({
      id: expect.any(String),
      email: 'ana@mail.com',
      rol: 'COLABORADORA',
      colectivoId: null,
      colaboradoraId: expect.any(String),
    });
    expect(setCookie).toMatch(/^token=eyJ/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Max-Age=3600/i);

    const perfil = await pedir('GET', `/colaboradoras/${cuerpo.colaboradoraId}`);
    expect(perfil.cuerpo.nickname).toBe('anadev');
  });

  test('nunca devuelve la contraseña ni su hash', async () => {
    const { cuerpo } = await registrarColaboradora();

    expect(JSON.stringify(cuerpo)).not.toMatch(/password|unaClaveSegura|scrypt/i);
  });

  test('con un email ya registrado (aunque cambie mayúsculas) responde 409', async () => {
    await registrarColaboradora();

    const { status } = await registrarColaboradora({ email: 'ANA@mail.com' });

    expect(status).toBe(409);
  });

  test('dos registros simultáneos con el mismo email: uno 201, el otro 409, y un solo perfil', async () => {
    const respuestas = await Promise.all([
      registrarColaboradora(),
      registrarColaboradora({ colaboradora: { nickname: 'otra', aceptaMensajesInternos: true } }),
    ]);

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
    const perfiles = (await pedir('GET', '/colaboradoras')).cuerpo;
    expect(perfiles.total).toBe(1);
    const creada = respuestas.find((r) => r.status === 201).cuerpo;
    expect(perfiles.resultados[0].id).toBe(creada.colaboradoraId);
  });

  test('con datos inválidos responde 400 y no crea nada', async () => {
    const { status, cuerpo } = await registrarColaboradora({ password: 'corta' });

    expect(status).toBe(400);
    expect(cuerpo.message).toContain("'password'");
    expect((await pedir('GET', '/colaboradoras')).cuerpo.total).toBe(0);
  });
});

describe('GET /auth/email-disponible', () => {
  const consultar = (email) =>
    pedir('GET', `/auth/email-disponible?email=${encodeURIComponent(email)}`);

  test('con un email sin cuenta responde disponible', async () => {
    const { status, cuerpo } = await consultar('ana@mail.com');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ email: 'ana@mail.com', disponible: true });
  });

  test('con un email registrado (aunque cambie mayúsculas y espacios) responde no disponible', async () => {
    await registrarColaboradora();

    const { status, cuerpo } = await consultar('  ANA@mail.com ');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ email: 'ana@mail.com', disponible: false });
  });

  test('sin email o con uno inválido responde 400', async () => {
    expect((await pedir('GET', '/auth/email-disponible')).status).toBe(400);
    expect((await consultar('ana')).status).toBe(400);
  });

  test('no se puede usar con otro método', async () => {
    expect((await pedir('POST', '/auth/email-disponible', { body: {} })).status).toBe(405);
  });
});

describe('login, /auth/yo y logout', () => {
  test('sin cookie, /auth/yo responde 401', async () => {
    expect((await pedir('GET', '/auth/yo')).status).toBe(401);
  });

  test('con un token inventado, /auth/yo responde 401', async () => {
    expect((await pedir('GET', '/auth/yo', { cookie: 'token=inventado' })).status).toBe(401);
  });

  test('si alguien edita el payload del token (rol: ADMIN), responde 401', async () => {
    const [header, , firma] = cookieDe((await registrarColaboradora()).setCookie)
      .replace('token=', '')
      .split('.');
    const payload = Buffer.from(JSON.stringify({ sub: 'x', rol: 'ADMIN' })).toString('base64url');

    const yo = await pedir('GET', '/auth/yo', { cookie: `token=${header}.${payload}.${firma}` });

    expect(yo.status).toBe(401);
  });

  test('con la cookie del registro, /auth/yo devuelve el usuario', async () => {
    const registro = await registrarColaboradora();

    const yo = await pedir('GET', '/auth/yo', { cookie: cookieDe(registro.setCookie) });

    expect(yo.status).toBe(200);
    expect(yo.cuerpo).toEqual(registro.cuerpo);
  });

  test('login con la contraseña correcta devuelve un token nuevo', async () => {
    const registro = await registrarColaboradora();

    const login = await pedir('POST', '/auth/login', {
      body: { email: 'Ana@Mail.com', password: 'unaClaveSegura' },
    });

    expect(login.status).toBe(200);
    expect(login.cuerpo.id).toBe(registro.cuerpo.id);
    const yo = await pedir('GET', '/auth/yo', { cookie: cookieDe(login.setCookie) });
    expect(yo.status).toBe(200);
  });

  test('login con contraseña incorrecta o email inexistente responde el mismo 401', async () => {
    await registrarColaboradora();

    const malaClave = await pedir('POST', '/auth/login', {
      body: { email: 'ana@mail.com', password: 'otraClave' },
    });
    const sinCuenta = await pedir('POST', '/auth/login', {
      body: { email: 'nadie@mail.com', password: 'unaClaveSegura' },
    });

    expect(malaClave.status).toBe(401);
    expect(sinCuenta.status).toBe(401);
    expect(malaClave.cuerpo.message).toBe(sinCuenta.cuerpo.message);
    expect(malaClave.setCookie).toBeNull();
  });

  test('logout borra la cookie (stateless: el servidor no tiene nada que invalidar)', async () => {
    const cookie = cookieDe((await registrarColaboradora()).setCookie);

    const logout = await pedir('POST', '/auth/logout', { cookie });

    expect(logout.status).toBe(204);
    expect(logout.setCookie).toMatch(/^token=;/);
  });

  test('logout sin cookie también responde 204', async () => {
    expect((await pedir('POST', '/auth/logout')).status).toBe(204);
  });
});

describe('POST /colaboradoras/:id/mensajes con el remitente del token', () => {
  let colaboradora;
  let proyecto;
  let cookieComedor;
  let usuarioComedor;
  let cookieOtroColectivo;

  beforeEach(async () => {
    colaboradora = (await registrarColaboradora()).cuerpo;

    const comedor = await registrarColectivo('laura@comedor.org', 'Comedor');
    cookieComedor = cookieDe(comedor.setCookie);
    usuarioComedor = comedor.cuerpo;
    cookieOtroColectivo = cookieDe((await registrarColectivo('equipo@otro.org', 'Otro')).setCookie);

    // Las habilidades las carga el admin: acá se crean directo con el service
    const habilidad = await habilidadService.crearHabilidad({ titulo: 'React', descripcion: 'UI' });
    // El proyecto lo crea el colectivo logueado: su colectivo sale del token, no del body
    proyecto = (
      await pedir('POST', '/proyectos', {
        cookie: cookieComedor,
        body: {
          titulo: 'Sitio web',
          descripcion: 'Para difundir la causa',
          perfiles: [
            {
              descripcion: 'Frontend',
              compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
              modalidades: ['GRATUITA'],
              habilidadesRequeridasIds: [habilidad.id],
            },
          ],
        },
      })
    ).cuerpo;
  });

  const enviarMensaje = (cookie) =>
    pedir('POST', `/colaboradoras/${colaboradora.colaboradoraId}/mensajes`, {
      cookie,
      body: { proyectoId: proyecto.id, contenido: 'Hola, ¿te sumás?' },
    });

  test('sin token responde 401', async () => {
    expect((await enviarMensaje()).status).toBe(401);
  });

  test('con el token de otro colectivo responde 403', async () => {
    expect((await enviarMensaje(cookieOtroColectivo)).status).toBe(403);
  });

  test('con el token de una colaboradora responde 403 (su rol no alcanza)', async () => {
    const cookieColaboradora = cookieDe(
      (
        await pedir('POST', '/auth/login', {
          body: { email: 'ana@mail.com', password: 'unaClaveSegura' },
        })
      ).setCookie
    );

    expect((await enviarMensaje(cookieColaboradora)).status).toBe(403);
  });

  test('con el token del colectivo dueño lo envía y registra qué cuenta lo mandó', async () => {
    const { status, cuerpo } = await enviarMensaje(cookieComedor);

    expect(status).toBe(201);
    expect(cuerpo.colectivoId).toBe(usuarioComedor.colectivoId);
    expect(cuerpo.enviadoPorId).toBe(usuarioComedor.id);
  });
});
