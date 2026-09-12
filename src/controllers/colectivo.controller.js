import * as colectivoService from '../services/colectivo.service.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(colectivoService.listarColectivos());
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const colectivo = colectivoService.obtenerColectivo(Number(req.params.id));
    res.status(200).json(colectivo);
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const colectivo = colectivoService.crearColectivo(req.body);
    res.status(201).json(colectivo);
  } catch (err) {
    next(err);
  }
};
