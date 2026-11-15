import { describe, expect, test } from '@jest/globals';
import * as mensajeDTO from '../../src/dtos/mensaje-interno.dto.js';
import { MensajeInterno } from '../../src/domain/mensajeria/mensaje-interno.js';
import { Proyecto } from '../../src/domain/proyecto/proyecto.js';
import { Perfil } from '../../src/domain/perfil/perfil.js';
import { IntentoDeEnvio } from '../../src/domain/mensajeria/intento-de-envio.js';
import { EstadoDeEnvio } from '../../src/domain/mensajeria/estado-de-envio.js';
import { EstadoEntregaExterna } from '../../src/domain/mensajeria/estado-entrega-externa.js';
import { TipoMedioDeContacto } from '../../src/domain/colaboradora/tipo-medio-de-contacto.js';

const { EMAIL, WHATSAPP } = TipoMedioDeContacto;

const crearMensaje = (extra = {}) =>
  new MensajeInterno({
    id: '6ac8368e-b9e0-4b81-a2ef-cc0001000000',
    colectivoId: '507f1f77-bcf8-46cd-a799-439011000000',
    colaboradoraId: '65f0a1b2-c3d4-4e5f-a607-182930000000',
    proyectoId: '507f191e-810c-4197-a29d-e860ea000000',
    contenido: 'Hola, ¿te sumás?',
    fecha: new Date('2026-05-01T10:00:00.000Z'),
    ...extra,
  });

const intento = (tipoMedio, estado, fecha = new Date('2026-05-01T10:00:01.000Z')) =>
  new IntentoDeEnvio({ tipoMedio, estado, fecha });

describe('desde', () => {
  test('devuelve los campos del mensaje con la fecha en formato ISO', () => {
    expect(
      mensajeDTO.desde(crearMensaje({ perfilId: '65f0a1b2-c3d4-4e5f-a607-182931000000' }))
    ).toEqual({
      id: '6ac8368e-b9e0-4b81-a2ef-cc0001000000',
      colectivoId: '507f1f77-bcf8-46cd-a799-439011000000',
      proyectoId: '507f191e-810c-4197-a29d-e860ea000000',
      perfilId: '65f0a1b2-c3d4-4e5f-a607-182931000000',
      enviadoPorId: null,
      colectivo: null,
      proyecto: null,
      perfil: null,
      contenido: 'Hola, ¿te sumás?',
      fecha: '2026-05-01T10:00:00.000Z',
      leido: false,
      envioExterno: { estado: EstadoEntregaExterna.NO_APLICA, intentos: [] },
    });
  });

  test('embebe un resumen del colectivo, el proyecto y el perfil sin perder los ids planos', () => {
    const PERFIL_ID = '65f0a1b2-c3d4-4e5f-a607-182931000000';
    const mensaje = crearMensaje({ perfilId: PERFIL_ID });
    mensaje.cargarContexto({
      colectivo: { id: mensaje.colectivoId, nombre: 'Manos a la obra', descripcion: 'x' },
      proyecto: new Proyecto({
        id: mensaje.proyectoId,
        titulo: 'Sistema de turnos',
        descripcion: 'Para el centro de salud',
        perfiles: [
          new Perfil({
            id: PERFIL_ID,
            descripcion: 'Frontend',
            habilidadesRequeridas: [],
            habilidadesOpcionales: [],
          }),
        ],
      }),
    });

    const dto = mensajeDTO.desde(mensaje);

    expect(dto.colectivo).toEqual({ id: mensaje.colectivoId, nombre: 'Manos a la obra' });
    expect(dto.proyecto).toEqual({ id: mensaje.proyectoId, titulo: 'Sistema de turnos' });
    expect(dto.perfil).toEqual({ id: PERFIL_ID, descripcion: 'Frontend' });
    expect(dto.colectivoId).toBe(mensaje.colectivoId);
    expect(dto.proyectoId).toBe(mensaje.proyectoId);
  });

  test('un perfil que ya no está en el proyecto sale como null', () => {
    const mensaje = crearMensaje({ perfilId: '65f0a1b2-c3d4-4e5f-a607-182932000000' });
    mensaje.cargarContexto({
      colectivo: null,
      proyecto: new Proyecto({ id: mensaje.proyectoId, titulo: 'T', descripcion: 'D' }),
    });

    expect(mensajeDTO.desde(mensaje).perfil).toBeNull();
  });

  test('no expone el id de la colaboradora: es siempre el de la URL', () => {
    expect(mensajeDTO.desde(crearMensaje())).not.toHaveProperty('colaboradoraId');
  });

  test('sin réplica externa informa NO_APLICA con una lista vacía de intentos', () => {
    expect(mensajeDTO.desde(crearMensaje()).envioExterno).toEqual({
      estado: 'NO_APLICA',
      intentos: [],
    });
  });

  test('con un intento exitoso informa ENVIADA', () => {
    const mensaje = crearMensaje();
    mensaje.registrarIntento(intento(EMAIL, EstadoDeEnvio.ENVIADO));

    const { envioExterno } = mensajeDTO.desde(mensaje);

    expect(envioExterno.estado).toBe('ENVIADA');
    expect(envioExterno.intentos).toEqual([
      { medio: 'EMAIL', estado: 'ENVIADO', fecha: '2026-05-01T10:00:01.000Z' },
    ]);
  });

  test('con un fallback informa los intentos en orden y el estado ENVIADA', () => {
    const mensaje = crearMensaje();
    mensaje.registrarIntento(intento(WHATSAPP, EstadoDeEnvio.FALLIDO));
    mensaje.registrarIntento(intento(EMAIL, EstadoDeEnvio.ENVIADO));

    const { envioExterno } = mensajeDTO.desde(mensaje);

    expect(envioExterno.estado).toBe('ENVIADA');
    expect(envioExterno.intentos.map((i) => [i.medio, i.estado])).toEqual([
      ['WHATSAPP', 'FALLIDO'],
      ['EMAIL', 'ENVIADO'],
    ]);
  });

  test('si fallaron todos los intentos informa FALLIDA', () => {
    const mensaje = crearMensaje();
    mensaje.registrarIntento(intento(WHATSAPP, EstadoDeEnvio.FALLIDO));
    mensaje.registrarIntento(intento(EMAIL, EstadoDeEnvio.FALLIDO));

    expect(mensajeDTO.desde(mensaje).envioExterno.estado).toBe('FALLIDA');
  });

  test('cada intento expone solo medio, estado y fecha: nunca el valor del contacto', () => {
    const mensaje = crearMensaje();
    mensaje.registrarIntento(intento(EMAIL, EstadoDeEnvio.ENVIADO));

    const [intentoDTO] = mensajeDTO.desde(mensaje).envioExterno.intentos;

    expect(Object.keys(intentoDTO).sort()).toEqual(['estado', 'fecha', 'medio']);
  });
});

describe('desdeLista', () => {
  test('convierte cada mensaje, conservando el orden', () => {
    const lista = mensajeDTO.desdeLista([
      crearMensaje({ id: 'a'.repeat(24) }),
      crearMensaje({ id: 'b'.repeat(24) }),
    ]);

    expect(lista.map((m) => m.id)).toEqual(['a'.repeat(24), 'b'.repeat(24)]);
    expect(lista.every((m) => m.envioExterno)).toBe(true);
  });

  test('con una lista vacía devuelve una lista vacía', () => {
    expect(mensajeDTO.desdeLista([])).toEqual([]);
  });
});
