import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';
import { idParamsSchema, postulacionParamsSchema } from '../schemas/id.schema.js';
import { desdePagina } from '../dtos/pagina.dto.js';
import {
  listarColaboracionesQuerySchema,
  listarPostulacionesQuerySchema,
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../schemas/colaboracion.schema.js';

export const listar = async (req, res) => {
  const paginacion = listarColaboracionesQuerySchema.parse(req.query);
  const pagina = await colaboracionService.listarColaboraciones(paginacion);
  res.status(200).json(desdePagina(pagina, colaboracionDTO.desdePublica));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboracion = await colaboracionService.obtenerColaboracionPublica(id);
  res.status(200).json(colaboracionDTO.desdePublica(colaboracion));
};

// --- Postulaciones ---

// El proyecto viene de la URL y la colaboradora de la sesión (requiereRol la garantiza)
export const postular = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const datos = postularseSchema.parse(req.body);
  const postulacion = await colaboracionService.postular({
    ...datos,
    proyectoId: id,
    colaboradoraId: req.usuario.colaboradoraId,
  });
  res.status(201).json(colaboracionDTO.desde(postulacion));
};

export const listarDelProyecto = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const paginacion = listarPostulacionesQuerySchema.parse(req.query);
  const pagina = await colaboracionService.listarPorProyecto(id, paginacion);
  res.status(200).json(desdePagina(pagina, colaboracionDTO.desdeParaElColectivo));
};

export const resolverDelProyecto = async (req, res) => {
  const { id, postulacionId } = postulacionParamsSchema.parse(req.params);
  const cambio = resolverPostulacionSchema.parse(req.body);
  const postulacion = await colaboracionService.resolverPostulacion({
    proyectoId: id,
    id: postulacionId,
    ...cambio,
  });
  res.status(200).json(colaboracionDTO.desdeParaElColectivo(postulacion));
};

export const listarDeLaColaboradora = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const paginacion = listarPostulacionesQuerySchema.parse(req.query);
  const pagina = await colaboracionService.listarPorColaboradora(id, paginacion);
  res.status(200).json(desdePagina(pagina, colaboracionDTO.desde));
};

export const resolverPropia = async (req, res) => {
  const { id, postulacionId } = postulacionParamsSchema.parse(req.params);
  const cambio = resolverPostulacionPropiaSchema.parse(req.body);
  const postulacion = await colaboracionService.resolverPostulacionPropia({
    colaboradoraId: id,
    id: postulacionId,
    ...cambio,
  });
  res.status(200).json(colaboracionDTO.desde(postulacion));
};
