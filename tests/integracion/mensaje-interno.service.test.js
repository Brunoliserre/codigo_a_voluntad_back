import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import * as mensajeService from '../../src/services/mensaje-interno.service.js';
import * as colaboradoraService from '../../src/services/colaboradora.service.js';
import * as proyectoService from '../../src/services/proyecto.service.js';
import * as colectivoService from '../../src/services/colectivo.service.js';
import * as habilidadService from '../../src/services/habilidad.service.js';
import { EstadoDeEnvio } from '../../src/domain/mensajeria/estado-de-envio.js';
import { EstadoEntregaExterna } from '../../src/domain/mensajeria/estado-entrega-externa.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';
import { SinMediosDeContactoError } from '../../src/errors/SinMediosDeContactoError.js';
import { Usuario } from '../../src/domain/usuario/usuario.js';
import { Rol } from '../../src/domain/usuario/rol.js';
import { cerrarMongo, iniciarMongo, limpiarColecciones } from '../helpers/mongo.js';

const { EMAIL, WHATSAPP, SMS } = TipoMedioDeContacto;

let proyecto;
let silencio;
const fallanOriginal = process.env.NOTIFICADOR_FALLAN;

beforeAll(iniciarMongo);
afterAll(cerrarMongo);

beforeEach(async () => {
  await limpiarColecciones();
  delete process.env.NOTIFICADOR_FALLAN;
  silencio = [
    jest.spyOn(console, 'log').mockImplementation(() => {}),
    jest.spyOn(console, 'warn').mockImplementation(() => {}),
  ];

  const react = await habilidadService.crearHabilidad({ titulo: 'React', descripcion: 'UI' });
  const colectivo = await colectivoService.crearColectivo({
    nombre: 'Almas Caritativas',
    descripcion: 'Ayudamos sin pedir nada a cambio',
    tipoColectivo: 'ONG',
  });
  proyecto = await proyectoService.crearProyecto({
    titulo: 'Sitio web',
    descripcion: 'Para difundir la causa',
    colectivoId: colectivo.id,
    perfiles: [
      {
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [react.id],
      },
    ],
  });
});

afterEach(() => {
  silencio.forEach((espia) => espia.mockRestore());
  if (fallanOriginal === undefined) delete process.env.NOTIFICADOR_FALLAN;
  else process.env.NOTIFICADOR_FALLAN = fallanOriginal;
});

const crearColaboradora = (extra = {}) =>
  colaboradoraService.crearColaboradora({
    nickname: 'ana',
    aceptaMensajesInternos: true,
    aceptaNotificacionesExternas: true,
    medioPreferido: WHATSAPP,
    mediosDeContacto: [
      { tipo: EMAIL, valor: 'ana@mail.com' },
      { tipo: WHATSAPP, valor: '+5491123324212' },
    ],
    ...extra,
  });

// Una cuenta del colectivo dueño del proyecto: el service solo mira su rol y su colectivo
const remitente = () =>
  new Usuario({
    email: 'equipo@almas.org',
    passwordHash: 'hash',
    rol: Rol.COLECTIVO,
    colectivoId: proyecto.colectivoId,
  });

const enviar = (colaboradora) =>
  mensajeService.enviarMensaje(
    colaboradora.id,
    { proyectoId: proyecto.id, contenido: 'Hola, ¿te sumás?' },
    remitente()
  );

const resumen = (mensaje) => mensaje.intentosDeEnvio.map((i) => [i.tipoMedio, i.estado]);

describe('enviarMensaje con notificaciones externas (de punta a punta)', () => {
  test('envía por el medio preferido y guarda el intento', async () => {
    const colaboradora = await crearColaboradora();

    const mensaje = await enviar(colaboradora);

    const [guardado] = (await mensajeService.listarMensajes(colaboradora.id)).resultados;
    expect(guardado.id).toBe(mensaje.id);
    expect(resumen(guardado)).toEqual([[WHATSAPP, EstadoDeEnvio.ENVIADO]]);
    expect(guardado.estadoEntregaExterna()).toBe(EstadoEntregaExterna.ENVIADA);
  });

  test('si falla el preferido, pasa a otro medio y guarda ambos intentos', async () => {
    process.env.NOTIFICADOR_FALLAN = 'WHATSAPP';
    const colaboradora = await crearColaboradora();

    await enviar(colaboradora);

    const [guardado] = (await mensajeService.listarMensajes(colaboradora.id)).resultados;
    expect(resumen(guardado)).toEqual([
      [WHATSAPP, EstadoDeEnvio.FALLIDO],
      [EMAIL, EstadoDeEnvio.ENVIADO],
    ]);
    expect(guardado.estadoEntregaExterna()).toBe(EstadoEntregaExterna.ENVIADA);
  });

  test('si fallan todos los medios, el mensaje interno queda guardado como FALLIDA', async () => {
    process.env.NOTIFICADOR_FALLAN = 'WHATSAPP,EMAIL,SMS';
    const colaboradora = await crearColaboradora();

    await enviar(colaboradora);

    const { resultados: mensajes } = await mensajeService.listarMensajes(colaboradora.id);
    expect(mensajes).toHaveLength(1);
    expect(resumen(mensajes[0])).toEqual([
      [WHATSAPP, EstadoDeEnvio.FALLIDO],
      [EMAIL, EstadoDeEnvio.FALLIDO],
    ]);
    expect(mensajes[0].estadoEntregaExterna()).toBe(EstadoEntregaExterna.FALLIDA);
  });

  test('sin consentimiento externo guarda el mensaje sin intentos', async () => {
    const colaboradora = await crearColaboradora({ aceptaNotificacionesExternas: false });

    await enviar(colaboradora);

    const [guardado] = (await mensajeService.listarMensajes(colaboradora.id)).resultados;
    expect(guardado.intentosDeEnvio).toEqual([]);
    expect(guardado.estadoEntregaExterna()).toBe(EstadoEntregaExterna.NO_APLICA);
  });

  test('con consentimiento externo y sin medios rechaza y no guarda el mensaje', async () => {
    const colaboradora = await crearColaboradora({ mediosDeContacto: [], medioPreferido: null });

    await expect(enviar(colaboradora)).rejects.toThrow(SinMediosDeContactoError);

    expect((await mensajeService.listarMensajes(colaboradora.id)).resultados).toEqual([]);
  });

  test('usa la prioridad fija cuando no hay medio preferido', async () => {
    const colaboradora = await crearColaboradora({
      medioPreferido: null,
      mediosDeContacto: [
        { tipo: SMS, valor: '+5491100000000' },
        { tipo: EMAIL, valor: 'ana@mail.com' },
      ],
    });

    await enviar(colaboradora);

    const [guardado] = (await mensajeService.listarMensajes(colaboradora.id)).resultados;
    expect(resumen(guardado)).toEqual([[EMAIL, EstadoDeEnvio.ENVIADO]]);
  });
});
