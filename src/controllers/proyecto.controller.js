import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearProyectoSchema, actualizarProyectoSchema } from '../schemas/proyecto.schema.js';

// Los handlers devuelven la Promise: así Express 5 deriva al errorHandler si se rechaza
export const listar = (req, res) =>
  proyectoService.listarProyectos().then((proyectos) => {
    res.status(200).json(proyectoDTO.desdeLista(proyectos));
  });

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  return proyectoService.obtenerProyecto(id).then((proyecto) => {
    res.status(200).json(proyectoDTO.desde(proyecto));
  });
};

export const crear = (req, res) => {
  const datosProyecto = crearProyectoSchema.parse(req.body);
  return proyectoService.crearProyecto(datosProyecto).then((proyecto) => {
    res.status(201).json(proyectoDTO.desde(proyecto));
  });
};

export const actualizar = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  actualizarProyectoSchema.parse(req.body);

  return proyectoService.finalizarProyecto(id).then((proyecto) => {
    res.status(200).json(proyectoDTO.desde(proyecto));
  });
};
