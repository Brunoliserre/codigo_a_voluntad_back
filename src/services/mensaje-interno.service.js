import * as mensajesRepo from '../repositories/mensaje-interno.repository.js';
import * as colaboradoraService from './colaboradora.service.js';
import * as proyectoService from './proyecto.service.js';
import { MensajeInterno } from '../domain/mensajeria/mensaje-interno.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { MensajeriaNoAceptadaError } from '../errors/MensajeriaNoAceptadaError.js';

export const enviarMensaje = async (colaboradoraId, { proyectoId, perfilId = null, contenido }) => {
  // En secuencia (y no con Promise.all): si no existen ni la colaboradora ni el proyecto,
  // siempre se informa primero la colaboradora, sin depender del timing.
  const colaboradora = await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const proyecto = await proyectoService.obtenerProyecto(proyectoId);

  if (perfilId && !proyecto.buscarPerfil(perfilId)) {
    throw new NotFoundError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyectoId}`
    );
  }

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(
      proyecto.id,
      'El proyecto está finalizado y no puede enviar mensajes'
    );
  }

  if (!colaboradora.puedeRecibirMensajes()) {
    throw new MensajeriaNoAceptadaError(colaboradora.id);
  }

  const mensaje = new MensajeInterno({
    colectivoId: proyecto.colectivoId,
    colaboradoraId: colaboradora.id,
    proyectoId: proyecto.id,
    perfilId,
    contenido,
  });

  return mensajesRepo.save(mensaje);
};

export const listarMensajes = async (colaboradoraId, filtros = {}) => {
  await colaboradoraService.obtenerColaboradora(colaboradoraId);
  return mensajesRepo.findByColaboradoraId(colaboradoraId, filtros);
};

export const marcarComoLeido = async (colaboradoraId, mensajeId) => {
  const mensaje = await mensajesRepo.findById(mensajeId);

  // Mismo 404 si no existe o es de otra colaboradora: no se revela qué ids hay en bandejas ajenas
  if (!mensaje || !mensaje.perteneceA(colaboradoraId)) {
    throw new NotFoundError(
      `No existe el mensaje con el id ${mensajeId} para la colaboradora ${colaboradoraId}`
    );
  }

  mensaje.marcarLeido();
  return mensajesRepo.save(mensaje);
};
