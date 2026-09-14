import * as proyectoService from '../services/proyecto.service.js';
import * as proyectoDTO from '../dtos/proyecto.dto.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(proyectoDTO.desdeLista(proyectoService.listarProyectos()));
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const proyecto = proyectoService.obtenerProyecto(Number(req.params.id));
    res.status(200).json(proyectoDTO.desde(proyecto));
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const proyecto = proyectoService.crearProyecto(req.body);
    res.status(201).json(proyectoDTO.desde(proyecto));
  } catch (err) {
    next(err);
  }
};

export const finalizar = (req, res, next) => {
  try {
    const proyecto = proyectoService.finalizarProyecto(Number(req.params.id));
    res.status(200).json(proyectoDTO.desde(proyecto));
  } catch (err) {
    next(err);
  }
};
