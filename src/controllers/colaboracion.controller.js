import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';
import { idParamsSchema, postulacionParamsSchema } from '../schemas/id.schema.js';
import {
  crearColaboracionSchema,
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../schemas/colaboracion.schema.js';

export const listar = async (req, res) => {
  const colaboraciones = await colaboracionService.listarColaboraciones();
  res.status(200).json(colaboracionDTO.desdeLista(colaboraciones));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboracion = await colaboracionService.obtenerColaboracion(id);
  res.status(200).json(colaboracionDTO.desde(colaboracion));
};

export const crear = async (req, res) => {
  const datosColaboracion = crearColaboracionSchema.parse(req.body);
  const colaboracion = await colaboracionService.crearColaboracion(datosColaboracion);
  res.status(201).json(colaboracionDTO.desde(colaboracion));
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
  const postulaciones = await colaboracionService.listarPorProyecto(id);
  res.status(200).json(colaboracionDTO.desdeLista(postulaciones));
};

export const resolverDelProyecto = async (req, res) => {
  const { id, postulacionId } = postulacionParamsSchema.parse(req.params);
  const cambio = resolverPostulacionSchema.parse(req.body);
  const postulacion = await colaboracionService.resolverPostulacion({
    proyectoId: id,
    id: postulacionId,
    ...cambio,
  });
  res.status(200).json(colaboracionDTO.desde(postulacion));
};

export const listarDeLaColaboradora = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const postulaciones = await colaboracionService.listarPorColaboradora(id);
  res.status(200).json(colaboracionDTO.desdeLista(postulaciones));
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
