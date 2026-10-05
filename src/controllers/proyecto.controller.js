import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearProyectoSchema, actualizarProyectoSchema } from '../schemas/proyecto.schema.js';

export const listar = async (req, res) => {
  const proyectos = await proyectoService.listarProyectos();
  res.status(200).json(proyectoDTO.desdeLista(proyectos));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const proyecto = await proyectoService.obtenerProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};

export const crear = async (req, res) => {
  const datosProyecto = crearProyectoSchema.parse(req.body);
  const proyecto = await proyectoService.crearProyecto(datosProyecto);
  res.status(201).json(proyectoDTO.desde(proyecto));
};

export const actualizar = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  // Por ahora la única actualización admitida es { estado: 'FINALIZADO' }
  actualizarProyectoSchema.parse(req.body);

  const proyecto = await proyectoService.finalizarProyecto(id);
  res.status(200).json(proyectoDTO.desde(proyecto));
};