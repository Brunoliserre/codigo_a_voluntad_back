import * as habilidadService from '../services/habilidad.service.js';
import * as habilidadDTO from '../dtos/habilidad.dto.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(habilidadDTO.desdeLista(habilidadService.listarHabilidades()));
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const habilidad = habilidadService.obtenerHabilidad(Number(req.params.id));
    res.status(200).json(habilidadDTO.desde(habilidad));
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const habilidad = habilidadService.crearHabilidad(req.body);
    res.status(201).json(habilidadDTO.desde(habilidad));
  } catch (err) {
    next(err);
  }
};
