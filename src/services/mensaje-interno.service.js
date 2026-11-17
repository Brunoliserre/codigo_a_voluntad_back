import * as mensajesRepo from '../repositories/mensaje-interno.repository.js';
import * as colaboradoraService from './colaboradora.service.js';
import * as proyectoService from './proyecto.service.js';
import * as colectivoService from './colectivo.service.js';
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

// Completa a qué colectivo y proyecto pertenece cada mensaje con una consulta por tipo (no una por
// mensaje). Si alguno ya no existe, el mensaje queda sin ese dato en vez de fallar.
const conContexto = async (mensajes) => {
  const unicos = (campo) => [...new Set(mensajes.map((m) => m[campo]).filter(Boolean))];
  const [colectivos, proyectos] = await Promise.all([
    colectivoService.obtenerColectivosPorIds(unicos('colectivoId')),
    proyectoService.obtenerProyectosPorIds(unicos('proyectoId')),
  ]);
  const colectivoPorId = new Map(colectivos.map((c) => [c.id, c]));
  const proyectoPorId = new Map(proyectos.map((p) => [p.id, p]));
  for (const mensaje of mensajes) {
    mensaje.cargarContexto({
      colectivo: colectivoPorId.get(mensaje.colectivoId),
      proyecto: proyectoPorId.get(mensaje.proyectoId),
    });
  }
  return mensajes;
};

export const enviarMensaje = async (
  colaboradoraId,
  { proyectoId, perfilId = null, contenido },
  remitente
) => {
  // En secuencia (y no con Promise.all): si no existen ni la colaboradora ni el proyecto,
  // siempre se informa primero la colaboradora, sin depender del timing.
  const colaboradora = await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const proyecto = await comoReferencia(() => proyectoService.obtenerProyecto(proyectoId));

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

  const [guardado] = await conContexto([await mensajesRepo.save(mensaje)]);
  return guardado;
};

// Devuelve una página de resultados junto con el total, igual que el resto de los listados
export const listarMensajes = async (
  colaboradoraId,
  { leido, pagina = 1, limite = 10, orden } = {}
) => {
  await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const [mensajes, total] = await Promise.all([
    mensajesRepo.findByColaboradoraId(colaboradoraId, { leido, pagina, limite, orden }),
    mensajesRepo.countByColaboradoraId(colaboradoraId, { leido }),
  ]);
  return { resultados: await conContexto(mensajes), pagina, limite, total };
};

// Para el contador de la cabecera: cuenta en la base sin traer los mensajes
export const contarNoLeidos = async (colaboradoraId) => {
  await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const total = await mensajesRepo.countByColaboradoraId(colaboradoraId, { leido: false });
  return { total };
};

// leido = true lo marca como leído; false lo vuelve a dejar sin leer
export const actualizarLeido = async (colaboradoraId, mensajeId, leido) => {
  const mensaje = await mensajesRepo.findById(mensajeId);

  // Mismo 404 si no existe o es de otra colaboradora: no se revela qué ids hay en bandejas ajenas
  if (!mensaje || !mensaje.perteneceA(colaboradoraId)) {
    throw new NotFoundError(
      `No existe el mensaje con el id ${mensajeId} para la colaboradora ${colaboradoraId}`
    );
  }

  if (leido) mensaje.marcarLeido();
  else mensaje.marcarNoLeido();
  const [actualizado] = await conContexto([await mensajesRepo.save(mensaje)]);
  return actualizado;
};
