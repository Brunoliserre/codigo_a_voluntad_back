import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import { desdePagina } from '../dtos/pagina.dto.js';
import { idParamsSchema, perfilParamsSchema, logroParamsSchema } from '../schemas/id.schema.js';
import { crearPerfilSchema, actualizarPerfilSchema } from '../schemas/perfil.schema.js';
import { crearLogroSchema, actualizarLogroSchema } from '../schemas/logro.schema.js';
import {
  crearProyectoSchema,
  actualizarProyectoSchema,
  buscarProyectosQuerySchema,
  proyectosDelColectivoQuerySchema,
} from '../schemas/proyecto.schema.js';

export const listar = async (req, res) => {
  const filtros = buscarProyectosQuerySchema.parse(req.query);
  const pagina = await proyectoService.listarProyectos(filtros);
  res.status(200).json(desdePagina(pagina, proyectoDTO.desde));
};

export const listarDelColectivo = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const filtros = proyectosDelColectivoQuerySchema.parse(req.query);
  const pagina = await proyectoService.listarProyectosDeColectivo(id, filtros);
  res.status(200).json(desdePagina(pagina, proyectoDTO.desde));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const proyecto = await proyectoService.obtenerProyectoConColaboraciones(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};

export const crear = async (req, res) => {
  const datosProyecto = crearProyectoSchema.parse(req.body);
  // El colectivo dueño es el de la sesión: no se acepta en el body (requiereRol garantiza que hay uno)
  const proyecto = await proyectoService.crearProyecto({
    ...datosProyecto,
    colectivoId: req.usuario.colectivoId,
  });
  res.status(201).json(proyectoDTO.desde(proyecto));
};

export const actualizar = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  // Por ahora la única actualización admitida es { estado: 'FINALIZADO' }
  actualizarProyectoSchema.parse(req.body);

  const proyecto = await proyectoService.finalizarProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};

// -- Perfiles --

export const listarPerfiles = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const perfiles = await proyectoService.listarPerfiles(id);
  res.status(200).json(proyectoDTO.desdeListaPerfiles(perfiles));
};

export const obtenerPerfil = async (req, res) => {
  const { id, perfilId } = perfilParamsSchema.parse(req.params);
  const perfil = await proyectoService.obtenerPerfil(id, perfilId);
  res.status(200).json(proyectoDTO.desdePerfil(perfil));
};

export const agregarPerfil = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const datosValidados = crearPerfilSchema.parse(req.body);
  const perfil = await proyectoService.agregarPerfil(id, datosValidados);
  res.status(201).json(proyectoDTO.desdePerfil(perfil));
};

export const actualizarPerfil = async (req, res) => {
  const { id, perfilId } = perfilParamsSchema.parse(req.params);
  const cambios = actualizarPerfilSchema.parse(req.body);
  const perfil = await proyectoService.actualizarPerfil(id, perfilId, cambios);
  res.status(200).json(proyectoDTO.desdePerfil(perfil));
};

export const eliminarPerfil = async (req, res) => {
  const { id, perfilId } = perfilParamsSchema.parse(req.params);
  await proyectoService.quitarPerfil(id, perfilId);
  res.status(204).send();
};

// --- Logros ---

export const listarLogros = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const logros = await proyectoService.listarLogros(id);
  res.status(200).json(proyectoDTO.desdeListaLogros(logros));
};

export const agregarLogro = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const datosValidados = crearLogroSchema.parse(req.body);
  const logro = await proyectoService.agregarLogro(id, datosValidados);
  res.status(201).json(proyectoDTO.desdeLogro(logro));
};

export const obtenerLogro = async (req, res) => {
  const { id, logroId } = logroParamsSchema.parse(req.params);
  const logro = await proyectoService.obtenerLogro(id, logroId);
  res.status(200).json(proyectoDTO.desdeLogro(logro));
};

export const actualizarLogro = async (req, res) => {
  const { id, logroId } = logroParamsSchema.parse(req.params);
  const cambios = actualizarLogroSchema.parse(req.body);
  const logro = await proyectoService.actualizarLogro(id, logroId, cambios);
  res.status(200).json(proyectoDTO.desdeLogro(logro));
};

export const eliminarLogro = async (req, res) => {
  const { id, logroId } = logroParamsSchema.parse(req.params);
  await proyectoService.quitarLogro(id, logroId);
  res.status(204).send();
};
