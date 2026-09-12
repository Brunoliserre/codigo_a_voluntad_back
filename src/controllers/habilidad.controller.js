import * as habilidadService from '../services/habilidad.service.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(habilidadService.listarHabilidades());
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const habilidad = habilidadService.obtenerHabilidad(Number(req.params.id));
    res.status(200).json(habilidad);
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const habilidad = habilidadService.crearHabilidad(req.body);
    res.status(201).json(habilidad);
  } catch (err) {
    next(err);
  }
};
