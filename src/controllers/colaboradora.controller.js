import * as colaboradoraService from '../services/colaboradora.service.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(colaboradoraService.listarColaboradoras());
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const colaboradora = colaboradoraService.obtenerColaboradora(Number(req.params.id));
    res.status(200).json(colaboradora);
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const colaboradora = colaboradoraService.crearColaboradora(req.body);
    res.status(201).json(colaboradora);
  } catch (err) {
    next(err);
  }
};
