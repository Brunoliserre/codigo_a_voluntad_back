import * as colectivoService from '../services/colectivo.service.js';
import * as proyectoService from '../services/proyecto.service.js';
import * as colectivoDTO from '../dtos/colectivo.dto.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import { desdePagina } from '../dtos/pagina.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import {
  actualizarColectivoSchema,
  buscarColectivosQuerySchema,
  crearColectivoSchema,
} from '../schemas/colectivo.schema.js';
import { buscarProyectosQuerySchema } from '../schemas/proyecto.schema.js';

export const listar = async (req, res) => {
  const filtros = buscarColectivosQuerySchema.parse(req.query);
  const pagina = await colectivoService.listarColectivos(filtros);
  res.status(200).json(desdePagina(pagina, colectivoDTO.desde));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colectivo = await colectivoService.obtenerColectivoConUbicacion(id);
  res.status(200).json(colectivoDTO.desde(colectivo));
};

export const crear = async (req, res) => {
  const datosColectivo = crearColectivoSchema.parse(req.body);
  const colectivo = await colectivoService.crearColectivo(datosColectivo);
  res.status(201).json(colectivoDTO.desde(colectivo));
};

export const actualizar = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const cambios = actualizarColectivoSchema.parse(req.body);
  const colectivo = await colectivoService.actualizarColectivo(id, cambios);
  res.status(200).json(colectivoDTO.desde(colectivo));
};

// Subcolección /colectivos/:id/proyectos: es la pantalla "mis proyectos" del colectivo logueado
// (el front toma su id de GET /auth/yo) y también la página pública de un colectivo.
// La query no acepta colectivoId (buscarProyectosQuerySchema es estricto): sale de la URL.
export const listarProyectos = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const filtros = buscarProyectosQuerySchema.parse(req.query);
  const pagina = await proyectoService.listarProyectosDeColectivo(id, filtros, req.usuario);
  res.status(200).json(desdePagina(pagina, proyectoDTO.desde));
};
