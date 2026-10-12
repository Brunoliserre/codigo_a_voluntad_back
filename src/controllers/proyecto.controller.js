import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import * as colaboradoraDTO from '../dtos/colaboradora.dto.js';
import { idParamsSchema, perfilParamsSchema, logroParamsSchema } from '../schemas/id.schema.js';
import { crearPerfilSchema } from '../schemas/perfil.schema.js';
import { crearLogroSchema } from '../schemas/logro.schema.js';
import {
  crearProyectoSchema,
  actualizarProyectoSchema,
  buscarProyectosQuerySchema,
} from '../schemas/proyecto.schema.js';

export const listar = async (req, res, next) => {
  try {
    const { potencialesParaColaboradoraId } = buscarProyectosQuerySchema.parse(req.query);

    if (potencialesParaColaboradoraId) {
      const proyectos = await proyectoService.buscarPotencialesParaColaboradora(
        potencialesParaColaboradoraId
      );
      return res.status(200).json(proyectoDTO.desdeLista(proyectos));
    }

    const proyectos = await proyectoService.listarProyectos();
    res.status(200).json(proyectoDTO.desdeLista(proyectos));
  } catch (error) {
    next(error);
  }
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const proyecto = await proyectoService.obtenerProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};

export const crear = async (req, res) => {
  const datosProyecto = crearProyectoSchema.parse(req.body);
  const proyecto = await proyectoService.crearProyecto(datosProyecto);
  res.location(`${req.baseUrl}/${proyecto.id}`);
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

export const listarPerfiles = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const perfiles = await proyectoService.listarPerfiles(id);
    res.status(200).json(proyectoDTO.desdeListaPerfiles(perfiles));
  } catch (error) {
    next(error);
  }
};

export const obtenerPerfil = async (req, res, next) => {
  try {
    const { id, perfilId } = perfilParamsSchema.parse(req.params);
    const perfil = await proyectoService.obtenerPerfil(id, perfilId);
    res.status(200).json(proyectoDTO.desdePerfil(perfil));
  } catch (error) {
    next(error);
  }
};

export const agregarPerfil = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const datosValidados = crearPerfilSchema.parse(req.body);
    const perfil = await proyectoService.agregarPerfil(id, datosValidados);
    res.location(`${req.baseUrl}/${id}/perfiles/${perfil.id}`);
    res.status(201).json(proyectoDTO.desdePerfil(perfil));
  } catch (error) {
    next(error);
  }
};

export const eliminarPerfil = async (req, res, next) => {
  try {
    const { id, perfilId } = perfilParamsSchema.parse(req.params);
    await proyectoService.quitarPerfil(id, perfilId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const buscarPotencialesColaboradoras = async (req, res, next) => {
  try {
    const { id, perfilId } = perfilParamsSchema.parse(req.params);
    const colaboradoras = await proyectoService.buscarPotencialesColaboradoras(id, perfilId);
    res.status(200).json(colaboradoraDTO.desdeLista(colaboradoras));
  } catch (error) {
    next(error);
  }
};

// --- Logros ---

export const listarLogros = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const logros = await proyectoService.listarLogros(id);
    res.status(200).json(proyectoDTO.desdeListaLogros(logros));
  } catch (error) {
    next(error);
  }
};

export const agregarLogro = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const datosValidados = crearLogroSchema.parse(req.body);
    const logro = await proyectoService.agregarLogro(id, datosValidados);
    res.status(201).json(proyectoDTO.desdeLogro(logro));
  } catch (error) {
    next(error);
  }
};

export const eliminarLogro = async (req, res, next) => {
  try {
    const { id, logroId } = logroParamsSchema.parse(req.params);
    await proyectoService.quitarLogro(id, logroId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};