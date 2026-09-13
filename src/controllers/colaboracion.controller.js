import * as colaboracionService from '../services/colaboracion.service.js';
import * as colaboracionDTO from '../dtos/colaboracion.dto.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(colaboracionDTO.desdeLista(colaboracionService.listarColaboraciones()));
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const colaboracion = colaboracionService.obtenerColaboracion(Number(req.params.id));
    res.status(200).json(colaboracionDTO.desde(colaboracion));
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const colaboracion = colaboracionService.crearColaboracion(req.body);
    res.status(201).json(colaboracionDTO.desde(colaboracion));
  } catch (err) {
    next(err);
  }
};
