import * as habilidadService from '../services/habilidad.service.js';
import * as habilidadDTO from '../dtos/habilidad.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearHabilidadSchema } from '../schemas/habilidad.schema.js';

// Los handlers devuelven la Promise: así Express 5 deriva al errorHandler si se rechaza
export const listar = (req, res) =>
  habilidadService.listarHabilidades().then((habilidades) => {
    res.status(200).json(habilidadDTO.desdeLista(habilidades));
  });

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  return habilidadService.obtenerHabilidad(id).then((habilidad) => {
    res.status(200).json(habilidadDTO.desde(habilidad));
  });
};

export const crear = (req, res) => {
  const datosHabilidad = crearHabilidadSchema.parse(req.body);
  return habilidadService.crearHabilidad(datosHabilidad).then((habilidad) => {
    res.status(201).json(habilidadDTO.desde(habilidad));
  });
};
