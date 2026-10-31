import * as proyectosRepo from '../repositories/proyecto.repository.js';
import * as colectivoService from './colectivo.service.js';
import * as habilidadService from './habilidad.service.js';
import { comoReferencia } from './referencia.js';
import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Perfil } from '../domain/perfil/perfil.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { Logro } from '../domain/proyecto/logro.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';

const construirPerfil = async ({
  descripcion,
  compromiso,
  modalidades = [],
  habilidadesRequeridasIds = [],
  habilidadesOpcionalesIds = [],
}) => {
  const habilidadesRequeridas = await habilidadService.obtenerPorIds(habilidadesRequeridasIds);
  const habilidadesOpcionales = await habilidadService.obtenerPorIds(habilidadesOpcionalesIds);

  return new Perfil({
    descripcion,
    compromiso: new Compromiso(compromiso), // ← acá, y solo acá
    modalidades,
    habilidadesRequeridas,
    habilidadesOpcionales,
  });
};

// Devuelve una página de resultados junto con el total, para que el cliente sepa cuántas páginas hay
export const listarProyectos = async ({ habilidades, estado, pagina = 1, limite = 10 } = {}) => {
  const filtros = { estado };
  if (habilidades) {
    const encontradas = await habilidadService.obtenerPorCodigos(habilidades);
    filtros.habilidadIds = encontradas.map((h) => h.id);
  }

  const [resultados, total] = await Promise.all([
    proyectosRepo.findAll({ ...filtros, pagina, limite }),
    proyectosRepo.count(filtros),
  ]);
  return { resultados, pagina, limite, total };
};

export const obtenerProyecto = async (id) => {
  const proyecto = await proyectosRepo.findById(id);
  if (!proyecto) throw new NotFoundError(`No existe el proyecto con el id ${id}`);
  return proyecto;
};

export const crearProyecto = async ({
  titulo,
  descripcion,
  perfiles = [],
  enlaceSistema = null,
  enlaceCodigoFuente = null,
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
    colectivoId: colectivo.id,
  });

  return proyectosRepo.save(proyecto);
};

export const finalizarProyecto = async (id) => {
  const proyecto = await obtenerProyecto(id);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(id, `El proyecto con el id ${id} ya está finalizado`);
  }

  proyecto.finalizar();
  return proyectosRepo.save(proyecto);
};

// --- Perfiles ---

export const agregarPerfil = async (proyectoId, datosPerfil) => {
  const proyecto = await obtenerProyecto(proyectoId);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyectoId);
  }

  const perfil = await construirPerfil(datosPerfil);
  proyecto.cargarPerfil(perfil);
  await proyectosRepo.save(proyecto);

  return perfil;
};

export const obtenerPerfil = async (proyectoId, perfilId) => {
  const proyecto = await obtenerProyecto(proyectoId);

  const perfil = proyecto.buscarPerfil(perfilId);
  if (!perfil) {
    throw new NotFoundError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyectoId}`
    );
  }

  return perfil;
};

export const quitarPerfil = async (proyectoId, perfilId) => {
  const proyecto = await obtenerProyecto(proyectoId);

  if (!proyecto.buscarPerfil(perfilId)) {
    throw new NotFoundError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyectoId}`
    );
  }

  proyecto.quitarPerfil(perfilId);
  await proyectosRepo.save(proyecto);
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
  await proyectosRepo.save(proyecto);

  return logro;
};

export const listarLogros = async (proyectoId) => {
  const proyecto = await obtenerProyecto(proyectoId);
  return proyecto.logros;
};

export const quitarLogro = async (proyectoId, logroId) => {
  const proyecto = await obtenerProyecto(proyectoId);

  if (!proyecto.buscarLogro(logroId)) {
    throw new NotFoundError(
      `No existe el logro con el id ${logroId} en el proyecto ${proyectoId}`
    );
  }

  proyecto.quitarLogro(logroId);
  await proyectosRepo.save(proyecto);
};

export const guardar = async (proyecto) => proyectosRepo.save(proyecto);