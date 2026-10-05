import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColaboracionSchema } from '../schemas/colaboracion.schema.js';

// Los handlers devuelven la Promise: así Express 5 deriva al errorHandler si se rechaza
export const listar = (req, res) =>
  colaboracionService.listarColaboraciones().then((colaboraciones) => {
    res.status(200).json(colaboracionDTO.desdeLista(colaboraciones));
  });

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  return colaboracionService.obtenerColaboracion(id).then((colaboracion) => {
    res.status(200).json(colaboracionDTO.desde(colaboracion));
  });
};

export const crear = (req, res) => {
  const datosColaboracion = crearColaboracionSchema.parse(req.body);
  return colaboracionService.crearColaboracion(datosColaboracion).then((colaboracion) => {
    res.status(201).json(colaboracionDTO.desde(colaboracion));
  });
};
