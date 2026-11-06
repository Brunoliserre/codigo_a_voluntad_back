import * as mensajesRepo from '../repositories/mensaje-interno.repository.js';
import * as colaboradoraService from './colaboradora.service.js';
import * as proyectoService from './proyecto.service.js';
import * as notificacionService from './notificacion.service.js';
import { comoReferencia } from './referencia.js';
import { MensajeInterno } from '../domain/mensajeria/mensaje-interno.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../errors/ReferenciaInexistenteError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { MensajeriaNoAceptadaError } from '../errors/MensajeriaNoAceptadaError.js';
import { SinMediosDeContactoError } from '../errors/SinMediosDeContactoError.js';
import { SinPermisoError } from '../errors/SinPermisoError.js';
import { Rol } from '../domain/usuario/rol.js';

// El remitente es el usuario logueado: tiene que ser una cuenta del colectivo dueño del proyecto.
// Ya no alcanza con conocer el id de un proyecto para escribir en su nombre.
export const enviarMensaje = async (
  colaboradoraId,
  { proyectoId, perfilId = null, contenido },
  remitente
) => {
  // En secuencia (y no con Promise.all): si no existen ni la colaboradora ni el proyecto,
  // siempre se informa primero la colaboradora, sin depender del timing.
  const colaboradora = await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const proyecto = await comoReferencia(() => proyectoService.obtenerProyecto(proyectoId));

  // Antes que el resto de las reglas: a quien no es del colectivo no se le cuenta nada más del proyecto
  const esDelColectivoDueno =
    remitente?.rol === Rol.COLECTIVO && remitente.colectivoId === proyecto.colectivoId;
  if (!esDelColectivoDueno) {
    throw new SinPermisoError(
      'Solo una cuenta del colectivo dueño del proyecto puede enviar mensajes desde él'
    );
  }

  if (perfilId && !proyecto.buscarPerfil(perfilId)) {
    throw new ReferenciaInexistenteError(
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

  if (colaboradora.puedeRecibirNotificacionesExternas() && !colaboradora.tieneMediosDeContacto()) {
    throw new SinMediosDeContactoError(colaboradora.id);
  }

  const mensaje = new MensajeInterno({
    colectivoId: remitente.colectivoId,
    colaboradoraId: colaboradora.id,
    proyectoId: proyecto.id,
    perfilId,
    enviadoPorId: remitente.id,
    contenido,
  });

  // Los intentos quedan registrados en el mensaje, que se guarda una sola vez. Si la réplica
  // falla, el mensaje interno igual se guarda: no puede depender de un servicio externo.
  if (colaboradora.puedeRecibirNotificacionesExternas()) {
    await notificacionService.replicarPorMedioExterno(colaboradora, mensaje);
  }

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
