import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearProyectoSchema } from '../schemas/proyecto.schema.js';

export const listar = (req, res) => {
  res.status(200).json(proyectoDTO.desdeLista(proyectoService.listarProyectos()));
};

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const proyecto = proyectoService.obtenerProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};

export const crear = (req, res) => {
  const datosProyecto = crearProyectoSchema.parse(req.body);
  return proyectoService.crearProyecto(datosProyecto).then((proyecto) => {
    res.status(201).json(proyectoDTO.desde(proyecto));
  });
};

export const finalizar = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const proyecto = proyectoService.finalizarProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};
