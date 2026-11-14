import * as proyectosRepo from '../repositories/proyecto.repository.js';
// El repositorio y no colaboracion.service: ese service ya importa a este, y se armaría un ciclo
import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as colectivoService from './colectivo.service.js';
import * as habilidadService from './habilidad.service.js';
import { comoReferencia } from './referencia.js';
import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Estado } from '../domain/proyecto/estado.js';
import { Perfil } from '../domain/perfil/perfil.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { Logro } from '../domain/proyecto/logro.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { FechaDeCierreVencidaError } from '../errors/FechaDeCierreVencidaError.js';
import { PerfilConColaboracionesError } from '../errors/PerfilConColaboracionesError.js';
import { CupoMenorQueAceptadasError } from '../errors/CupoMenorQueAceptadasError.js';
import { ColaboracionModificadaError } from '../errors/ColaboracionModificadaError.js';
import { ProyectoModificadoError } from '../errors/ProyectoModificadoError.js';

// Guarda el proyecto o, si otro pedido lo guardó desde que este lo leyó, responde 409 sin pisar ese
// cambio (proyecto.repository#save). Así una edición que llega junto con la finalización no puede
// volver a ACTIVO un proyecto ya finalizado
const guardarProyecto = async (proyecto) => {
  if (!(await proyectosRepo.save(proyecto))) throw new ProyectoModificadoError(proyecto.id);
  return proyecto;
};

const perfilDe = (proyecto, perfilId) => {
  const perfil = proyecto.buscarPerfil(perfilId);
  if (!perfil) {
    throw new NotFoundError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyecto.id}`
    );
  }
  return perfil;
};

const logroDe = (proyecto, logroId) => {
  const logro = proyecto.buscarLogro(logroId);
  if (!logro) {
    throw new NotFoundError(
      `No existe el logro con el id ${logroId} en el proyecto ${proyecto.id}`
    );
  }
  return logro;
};

const construirPerfil = async ({
  descripcion,
  compromiso,
  modalidades = [],
  habilidadesRequeridasIds = [],
  habilidadesOpcionalesIds = [],
  cupo = null,
}) => {
  const habilidadesRequeridas = await habilidadService.obtenerPorIds(habilidadesRequeridasIds);
  const habilidadesOpcionales = await habilidadService.obtenerPorIds(habilidadesOpcionalesIds);

  return new Perfil({
    descripcion,
    compromiso: new Compromiso(compromiso), // ← acá, y solo acá
    modalidades,
    habilidadesRequeridas,
    habilidadesOpcionales,
    cupo,
  });
};

// La página del proyecto muestra quiénes participan o participaron (aceptadas y finalizadas). Las
// anónimas figuran igual que las demás: el DTO es el que no dice quién la hizo
const conColaboraciones = async (proyectos) => {
  if (proyectos.length === 0) return proyectos;
  const porId = new Map(proyectos.map((proyecto) => [proyecto.id, proyecto]));
  const participaciones = await colaboracionesRepo.findParticipacionesDeProyectos([
    ...porId.keys(),
  ]);
  for (const colaboracion of participaciones) {
    porId.get(colaboracion.proyecto.id).cargarColaboracion(colaboracion);
  }
  return proyectos;
};

// Devuelve una página de resultados junto con el total, para que el cliente sepa cuántas páginas hay
export const listarProyectos = async ({
  q,
  habilidades,
  estado,
  colectivoId,
  aceptaPostulaciones,
  pagina = 1,
  limite = 10,
} = {}) => {
  const filtros = { q, estado, colectivoId, aceptaPostulaciones };
  if (habilidades) {
    const encontradas = await habilidadService.obtenerPorCodigos(habilidades);
    filtros.habilidadIds = encontradas.map((h) => h.id);
  }

  const [resultados, total] = await Promise.all([
    proyectosRepo.findAll({ ...filtros, pagina, limite }),
    proyectosRepo.count(filtros),
  ]);
  return { resultados: await conColaboraciones(resultados), pagina, limite, total };
};

// Los proyectos de un colectivo, con los mismos filtros y paginación que el listado general.
// 404 si el colectivo no existe; si existe y no tiene proyectos, la página viene vacía.
export const listarProyectosDeColectivo = async (colectivoId, filtros = {}) => {
  await colectivoService.obtenerColectivo(colectivoId);
  return listarProyectos({ ...filtros, colectivoId });
};

export const obtenerProyecto = async (id) => {
  const proyecto = await proyectosRepo.findById(id);
  if (!proyecto) throw new NotFoundError(`No existe el proyecto con el id ${id}`);
  return proyecto;
};

export const obtenerProyectoConColaboraciones = async (id) => {
  const [proyecto] = await conColaboraciones([await obtenerProyecto(id)]);
  return proyecto;
};

export const crearProyecto = async ({
  titulo,
  descripcion,
  perfiles = [],
  enlaceSistema = null,
  enlaceCodigoFuente = null,
  busquedaAbierta = true,
  busquedaHasta = null,
  colectivoId,
}) => {
  const colectivo = await comoReferencia(() => colectivoService.obtenerColectivo(colectivoId));

  const perfilesConstruidos = [];
  for (const datosPerfil of perfiles) {
    perfilesConstruidos.push(await construirPerfil(datosPerfil));
  }

  const proyecto = new Proyecto({
    titulo,
    descripcion,
    perfiles: perfilesConstruidos,
    enlaceSistema,
    enlaceCodigoFuente,
    busquedaAbierta,
    busquedaHasta,
    colectivoId: colectivo.id,
  });

  return guardarProyecto(proyecto);
};

const MAX_INTENTOS_DE_CIERRE = 5;

const cerrarColaboraciones = async (proyectoId) => {
  for (let intento = 0; intento < MAX_INTENTOS_DE_CIERRE; intento += 1) {
    const activas = (await colaboracionesRepo.findByProyectoId(proyectoId)).filter((c) =>
      c.estaActiva()
    );
    const fecha = new Date();
    const cambios = activas.map((colaboracion) => {
      const estadoAnterior = colaboracion.estado;
      colaboracion.cerrarPorFinDelProyecto(fecha);
      return { colaboracion, estadoAnterior };
    });
    if (await colaboracionesRepo.guardarTransiciones(cambios)) return;
  }
  throw new ColaboracionModificadaError();
};

// Repara los cierres que quedaron a medias: si al finalizar un proyecto el cierre de sus
// colaboraciones falló (un error de Mongo, reintentos agotados), quedan aceptadas o pendientes en pie
// en un proyecto finalizado, y ningún pedido las puede cerrar después. Esto las cierra igual que la
// finalización. Lo corre periódicamente src/jobs/reparar-cierres.js. Un proyecto que falla no frena
// a los demás: queda para la próxima pasada
export const repararCierresAMedias = async () => {
  const conActivas = await colaboracionesRepo.findProyectoIdsConActivas();
  if (conActivas.length === 0) return { reparados: [], fallidos: [] };

  const reparados = [];
  const fallidos = [];
  for (const id of await proyectosRepo.findIdsFinalizados(conActivas)) {
    try {
      await cerrarColaboraciones(id);
      reparados.push(id);
    } catch (error) {
      fallidos.push({ id, error });
    }
  }
  return { reparados, fallidos };
};

// El PATCH del proyecto: edita los datos y la convocatoria y, si viene estado FINALIZADO, lo
// finaliza. Un proyecto finalizado no se edita más, ni siquiera para volver a finalizarlo (409).
// La fecha vencida se valida solo si el pedido toca la convocatoria: un proyecto cuya convocatoria
// venció con el tiempo igual puede cambiar su título.
// Al finalizar, primero se guarda el proyecto (desde ahí no entran postulaciones ni aceptaciones
// nuevas) y después se cierran sus colaboraciones: las aceptadas quedan FINALIZADAS y las
// pendientes, CANCELADAS
export const actualizarProyecto = async (
  id,
  { estado, busquedaAbierta, busquedaHasta, ...datos }
) => {
  const proyecto = await obtenerProyecto(id);
  const finaliza = estado === Estado.FINALIZADO;

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(
      id,
      `El proyecto con el id ${id} está finalizado y no se puede modificar`
    );
  }

  proyecto.cambiarDatos(datos);

  if (busquedaAbierta !== undefined || busquedaHasta !== undefined) {
    proyecto.cambiarBusqueda({ abierta: busquedaAbierta, hasta: busquedaHasta });
    if (proyecto.busquedaVencida()) throw new FechaDeCierreVencidaError(id);
  }

  if (finaliza) proyecto.finalizar();

  await guardarProyecto(proyecto);
  if (finaliza) await cerrarColaboraciones(id);
  const [actualizado] = await conColaboraciones([proyecto]);
  return actualizado;
};

// Finalizar sin otros cambios (lo usan la seed y los tests): es el mismo camino que el PATCH
export const finalizarProyecto = (id) => actualizarProyecto(id, { estado: Estado.FINALIZADO });

// --- Perfiles ---

export const agregarPerfil = async (proyectoId, datosPerfil) => {
  const proyecto = await obtenerProyecto(proyectoId);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyectoId);
  }

  const perfil = await construirPerfil(datosPerfil);
  proyecto.cargarPerfil(perfil);
  await guardarProyecto(proyecto);

  return perfil;
};

export const obtenerPerfil = async (proyectoId, perfilId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  return perfilDe(proyecto, perfilId);
};

// Aplica solo los campos enviados sobre el perfil guardado. Si algo falla (una habilidad inexistente),
// se lanza antes del save y el proyecto guardado no cambia.
export const actualizarPerfil = async (
  proyectoId,
  perfilId,
  { descripcion, compromiso, modalidades, habilidadesRequeridasIds, habilidadesOpcionalesIds, cupo }
) => {
  const proyecto = await obtenerProyecto(proyectoId);
  const perfil = perfilDe(proyecto, perfilId);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(
      proyectoId,
      `El proyecto con el id ${proyectoId} está finalizado y no admite cambios en sus perfiles`
    );
  }

  // El cupo no puede quedar por debajo de las colaboraciones ya aceptadas. Se valida antes de
  // tocar nada para que, si falla, el perfil no quede a medio modificar.
  if (cupo !== undefined && cupo !== null) {
    const aceptadas = await colaboracionesRepo.contarAceptadasPorPerfil(proyectoId, perfilId);
    if (cupo < aceptadas) throw new CupoMenorQueAceptadasError(perfilId, cupo, aceptadas);
  }

  if (descripcion !== undefined) {
    perfil.cambiarDescripcion(descripcion);
  }
  if (compromiso !== undefined) {
    perfil.cambiarCompromiso(new Compromiso(compromiso));
  }
  if (modalidades !== undefined) {
    perfil.cambiarModalidades(modalidades);
  }
  if (habilidadesRequeridasIds !== undefined) {
    perfil.cambiarHabilidadesRequeridas(
      await habilidadService.obtenerPorIds(habilidadesRequeridasIds)
    );
  }
  if (habilidadesOpcionalesIds !== undefined) {
    perfil.cambiarHabilidadesOpcionales(
      await habilidadService.obtenerPorIds(habilidadesOpcionalesIds)
    );
  }

  if (cupo !== undefined) {
    perfil.cambiarCupo(cupo);
  }

  await guardarProyecto(proyecto);
  return perfil;
};

// Un perfil con colaboraciones no se puede quitar: las colaboraciones quedarían apuntando a un perfil
// que ya no existe.
export const quitarPerfil = async (proyectoId, perfilId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  perfilDe(proyecto, perfilId);

  if (await colaboracionesRepo.existsByPerfil(proyectoId, perfilId)) {
    throw new PerfilConColaboracionesError(perfilId);
  }

  proyecto.quitarPerfil(perfilId);
  await guardarProyecto(proyecto);
};

export const listarPerfiles = async (proyectoId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  return proyecto.perfiles;
};

// --- Logros ---

export const agregarLogro = async (proyectoId, { descripcion, porcentajeConcrecion, fecha }) => {
  const proyecto = await obtenerProyecto(proyectoId);

  const logro = new Logro({ descripcion, porcentajeConcrecion, fecha });
  proyecto.cargarLogro(logro);
  await guardarProyecto(proyecto);

  return logro;
};

export const listarLogros = async (proyectoId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  return proyecto.logros;
};

export const obtenerLogro = async (proyectoId, logroId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  return logroDe(proyecto, logroId);
};

// Igual que agregarLogro, no valida que el proyecto esté activo
export const actualizarLogro = async (
  proyectoId,
  logroId,
  { descripcion, porcentajeConcrecion, fecha }
) => {
  const proyecto = await obtenerProyecto(proyectoId);
  const logro = logroDe(proyecto, logroId);

  if (descripcion !== undefined) {
    logro.cambiarDescripcion(descripcion);
  }
  if (porcentajeConcrecion !== undefined) {
    logro.cambiarPorcentajeConcrecion(porcentajeConcrecion);
  }
  if (fecha !== undefined) {
    logro.cambiarFecha(fecha);
  }

  await guardarProyecto(proyecto);
  return logro;
};

export const quitarLogro = async (proyectoId, logroId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  logroDe(proyecto, logroId);

  proyecto.quitarLogro(logroId);
  await guardarProyecto(proyecto);
};

export const guardar = (proyecto) => guardarProyecto(proyecto);
