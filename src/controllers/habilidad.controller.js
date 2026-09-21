import * as habilidadService from '../services/habilidad.service.js';
import * as habilidadDTO from '../dtos/habilidad.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearHabilidadSchema } from '../schemas/habilidad.schema.js';

export const listar = (req, res) => {
  res.status(200).json(habilidadDTO.desdeLista(habilidadService.listarHabilidades()));
};

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const habilidad = habilidadService.obtenerHabilidad(id);
  res.status(200).json(habilidadDTO.desde(habilidad));
};

export const crear = (req, res) => {
  const datosHabilidad = crearHabilidadSchema.parse(req.body);
  const habilidad = habilidadService.crearHabilidad(datosHabilidad);
  res.status(201).json(habilidadDTO.desde(habilidad));
};
