import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColaboracionSchema } from '../schemas/colaboracion.schema.js';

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
  res.location(`${req.baseUrl}/${colaboracion.id}`);
  res.status(201).json(colaboracionDTO.desde(colaboracion));
};