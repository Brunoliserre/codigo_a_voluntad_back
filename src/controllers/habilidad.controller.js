import * as habilidadService from '../services/habilidad.service.js';
import * as habilidadDTO from '../dtos/habilidad.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { actualizarHabilidadSchema, crearHabilidadSchema } from '../schemas/habilidad.schema.js';

export const listar = async (req, res) => {
  const habilidades = await habilidadService.listarHabilidades();
  res.status(200).json(habilidadDTO.desdeLista(habilidades));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const habilidad = await habilidadService.obtenerHabilidad(id);
  res.status(200).json(habilidadDTO.desde(habilidad));
};

export const crear = async (req, res) => {
  const datosHabilidad = crearHabilidadSchema.parse(req.body);
  const habilidad = await habilidadService.crearHabilidad(datosHabilidad);
  res.status(201).json(habilidadDTO.desde(habilidad));
};

export const actualizar = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { titulo } = actualizarHabilidadSchema.parse(req.body);
  const habilidad = await habilidadService.renombrarHabilidad(id, titulo);
  res.status(200).json(habilidadDTO.desde(habilidad));
};
