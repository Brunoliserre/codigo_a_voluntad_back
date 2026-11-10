import { describe, expect, test } from '@jest/globals';
import { Colaboradora } from '../../src/domain/colaboradora/colaboradora.js';
import { MedioDeContacto } from '../../src/domain/colaboradora/medio-de-contacto.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

const nuevaColaboradora = (extra = {}) => new Colaboradora({ nickname: 'superDev123', ...extra });

const medio = (tipo) => (valor) => new MedioDeContacto({ tipo, valor });
const email = medio(TipoMedioDeContacto.EMAIL);
const whatsapp = medio(TipoMedioDeContacto.WHATSAPP);
const sms = medio(TipoMedioDeContacto.SMS);

describe('Colaboradora', () => {
  test('arranca sin habilidades, pronombres, medios de contacto ni colaboraciones si no se indican', () => {
    const colaboradora = nuevaColaboradora();

    expect(colaboradora.habilidades).toEqual([]);
    expect(colaboradora.pronombres).toEqual([]);
    expect(colaboradora.mediosDeContacto).toEqual([]);
    expect(colaboradora.colaboraciones).toEqual([]);
  });

  describe('nombreVisible', () => {
    test('prioriza el nickname aunque también haya nombre y apellido', () => {
      const colaboradora = nuevaColaboradora({ nombre: 'Ana', apellido: 'Pérez' });

      expect(colaboradora.nombreVisible).toBe('superDev123');
    });

    test('arma "nombre apellido" cuando no hay nickname', () => {
      const colaboradora = new Colaboradora({ nombre: 'Ana', apellido: 'Pérez' });

      expect(colaboradora.nombreVisible).toBe('Ana Pérez');
    });

    test('no deja un espacio colgando cuando hay nombre pero no apellido', () => {
      const colaboradora = new Colaboradora({ nombre: 'Ana' });

      expect(colaboradora.nombreVisible).toBe('Ana');
    });
  });

  describe('id de dominio', () => {
    test('se genera un UUID al crearse, sin depender de la persistencia', () => {
      const colaboradora = nuevaColaboradora();

      expect(colaboradora.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    });

    test('cada instancia tiene un id distinto', () => {
      expect(nuevaColaboradora().id).not.toBe(nuevaColaboradora().id);
    });
  });

  describe('cargarColaboracion', () => {
    test('agrega la colaboración a la lista', () => {
      const colaboradora = nuevaColaboradora();
      const colaboracion = { id: 1 };

      colaboradora.cargarColaboracion(colaboracion);

      expect(colaboradora.colaboraciones).toEqual([colaboracion]);
    });

    test('conserva el orden de carga al agregar varias colaboraciones', () => {
      const colaboradora = nuevaColaboradora();
      const primera = { id: 1 };
      const segunda = { id: 2 };

      colaboradora.cargarColaboracion(primera);
      colaboradora.cargarColaboracion(segunda);

      expect(colaboradora.colaboraciones).toEqual([primera, segunda]);
    });
  });

  describe('puedeRecibirMensajes', () => {
    test('por defecto no acepta mensajes internos', () => {
      expect(nuevaColaboradora().puedeRecibirMensajes()).toBe(false);
    });

    test('acepta mensajes si se indicó al construirla', () => {
      const colaboradora = nuevaColaboradora({ aceptaMensajesInternos: true });

      expect(colaboradora.puedeRecibirMensajes()).toBe(true);
    });
  });

  describe('cambiarPreferenciaDeMensajes', () => {
    test('habilita los mensajes internos', () => {
      const colaboradora = nuevaColaboradora();

      colaboradora.cambiarPreferenciaDeMensajes(true);

      expect(colaboradora.puedeRecibirMensajes()).toBe(true);
    });

    test('deshabilita los mensajes internos', () => {
      const colaboradora = nuevaColaboradora({ aceptaMensajesInternos: true });

      colaboradora.cambiarPreferenciaDeMensajes(false);

      expect(colaboradora.puedeRecibirMensajes()).toBe(false);
    });
  });

  describe('notificaciones externas', () => {
    test('arranca sin aceptar notificaciones externas ni medio preferido', () => {
      const colaboradora = nuevaColaboradora();

      expect(colaboradora.aceptaNotificacionesExternas).toBe(false);
      expect(colaboradora.puedeRecibirNotificacionesExternas()).toBe(false);
      expect(colaboradora.medioPreferido).toBeNull();
    });

    test('cambiarPreferenciaDeNotificacionesExternas habilita y deshabilita', () => {
      const colaboradora = nuevaColaboradora();

      colaboradora.cambiarPreferenciaDeNotificacionesExternas(true);
      expect(colaboradora.puedeRecibirNotificacionesExternas()).toBe(true);

      colaboradora.cambiarPreferenciaDeNotificacionesExternas(false);
      expect(colaboradora.puedeRecibirNotificacionesExternas()).toBe(false);
    });

    test('cambiarMedioPreferido asigna y permite borrar el medio preferido', () => {
      const colaboradora = nuevaColaboradora();

      colaboradora.cambiarMedioPreferido(TipoMedioDeContacto.SMS);
      expect(colaboradora.medioPreferido).toBe(TipoMedioDeContacto.SMS);

      colaboradora.cambiarMedioPreferido(null);
      expect(colaboradora.medioPreferido).toBeNull();
    });

    describe('tieneMediosDeContacto / tieneMedioDeTipo', () => {
      test('sin medios, ambos son falsos', () => {
        const colaboradora = nuevaColaboradora();

        expect(colaboradora.tieneMediosDeContacto()).toBe(false);
        expect(colaboradora.tieneMedioDeTipo(TipoMedioDeContacto.EMAIL)).toBe(false);
      });

      test('con medios, reconoce los tipos registrados y no los demás', () => {
        const colaboradora = nuevaColaboradora({ mediosDeContacto: [email('a@mail.com')] });

        expect(colaboradora.tieneMediosDeContacto()).toBe(true);
        expect(colaboradora.tieneMedioDeTipo(TipoMedioDeContacto.EMAIL)).toBe(true);
        expect(colaboradora.tieneMedioDeTipo(TipoMedioDeContacto.SMS)).toBe(false);
      });
    });

    describe('consentimientoExternoCoherente', () => {
      test.each([
        { internos: false, externas: false, esperado: true },
        { internos: true, externas: false, esperado: true },
        { internos: true, externas: true, esperado: true },
        { internos: false, externas: true, esperado: false },
      ])(
        'internos=$internos, externas=$externas -> $esperado',
        ({ internos, externas, esperado }) => {
          const colaboradora = nuevaColaboradora({
            aceptaMensajesInternos: internos,
            aceptaNotificacionesExternas: externas,
          });

          expect(colaboradora.consentimientoExternoCoherente()).toBe(esperado);
        }
      );
    });

    describe('mediosEnOrdenDeEnvio', () => {
      const tipos = (colaboradora) => colaboradora.mediosEnOrdenDeEnvio().map((m) => m.tipo);

      test('sin medios devuelve una lista vacía', () => {
        expect(nuevaColaboradora().mediosEnOrdenDeEnvio()).toEqual([]);
      });

      test('sin preferido, ordena por prioridad fija: EMAIL, WHATSAPP, SMS', () => {
        const colaboradora = nuevaColaboradora({
          mediosDeContacto: [sms('111'), email('a@mail.com'), whatsapp('222')],
        });

        expect(tipos(colaboradora)).toEqual(['EMAIL', 'WHATSAPP', 'SMS']);
      });

      test('el tipo preferido va primero y el resto sigue por prioridad fija', () => {
        const colaboradora = nuevaColaboradora({
          medioPreferido: TipoMedioDeContacto.SMS,
          mediosDeContacto: [email('a@mail.com'), whatsapp('222'), sms('111')],
        });

        expect(tipos(colaboradora)).toEqual(['SMS', 'EMAIL', 'WHATSAPP']);
      });

      test('dentro de un mismo tipo respeta el orden de registro', () => {
        const colaboradora = nuevaColaboradora({
          mediosDeContacto: [email('segundo@mail.com'), sms('111'), email('primero@mail.com')],
        });

        expect(colaboradora.mediosEnOrdenDeEnvio().map((m) => m.valor)).toEqual([
          'segundo@mail.com',
          'primero@mail.com',
          '111',
        ]);
      });

      test('ignora un preferido que no tiene registrado', () => {
        const colaboradora = nuevaColaboradora({
          medioPreferido: TipoMedioDeContacto.WHATSAPP,
          mediosDeContacto: [sms('111'), email('a@mail.com')],
        });

        expect(tipos(colaboradora)).toEqual(['EMAIL', 'SMS']);
      });

      test('devuelve los medios completos, con su valor', () => {
        const medio = email('a@mail.com');
        const colaboradora = nuevaColaboradora({ mediosDeContacto: [medio] });

        expect(colaboradora.mediosEnOrdenDeEnvio()).toEqual([medio]);
      });
    });
  });
});

describe('tieneIdentificacion', () => {
  test.each([
    ['con nickname', { nickname: 'ana' }, true],
    ['con nombre y apellido', { nickname: null, nombre: 'Ana', apellido: 'Pérez' }, true],
    ['con solo el nombre', { nickname: null, nombre: 'Ana' }, false],
    ['sin nada', { nickname: null }, false],
  ])('%s: %s', (_caso, datos, esperado) => {
    expect(nuevaColaboradora(datos).tieneIdentificacion()).toBe(esperado);
  });
});

describe('cambiarDatosPersonales', () => {
  test('cambia solo los campos presentes y null borra', () => {
    const colaboradora = nuevaColaboradora({ cuentaGithub: 'ana-gh', presentacion: 'Hola' });

    colaboradora.cambiarDatosPersonales({ presentacion: 'Backend', cuentaGithub: null });

    expect(colaboradora.presentacion).toBe('Backend');
    expect(colaboradora.cuentaGithub).toBeNull();
    expect(colaboradora.nickname).toBe('superDev123');
  });

  test('ignora los campos que no son datos personales', () => {
    const colaboradora = nuevaColaboradora();

    colaboradora.cambiarDatosPersonales({ id: 'otro', aceptaMensajesInternos: true });

    expect(colaboradora.id).not.toBe('otro');
    expect(colaboradora.aceptaMensajesInternos).toBe(false);
  });
});
