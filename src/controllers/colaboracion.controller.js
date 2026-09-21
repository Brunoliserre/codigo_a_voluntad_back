import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColaboracionSchema } from '../schemas/colaboracion.schema.js';

export const listar = (req, res) => {
  res.status(200).json(colaboracionDTO.desdeLista(colaboracionService.listarColaboraciones()));
};

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboracion = colaboracionService.obtenerColaboracion(id);
  res.status(200).json(colaboracionDTO.desde(colaboracion));
};

export const crear = (req, res) => {
  const datosColaboracion = crearColaboracionSchema.parse(req.body);
  return colaboracionService.crearColaboracion(datosColaboracion).then((colaboracion) => {
    res.status(201).json(colaboracionDTO.desde(colaboracion));
  });
};
