import * as colaboradoraService from '../services/colaboradora.service.js';
import * as colaboradoraDTO from '../dtos/colaboradora.dto.js';

export const listar = (req, res, next) => {
  try {
    res.status(200).json(colaboradoraDTO.desdeLista(colaboradoraService.listarColaboradoras()));
  } catch (err) {
    next(err);
  }
};

export const obtener = (req, res, next) => {
  try {
    const colaboradora = colaboradoraService.obtenerColaboradora(Number(req.params.id));
    res.status(200).json(colaboradoraDTO.desde(colaboradora));
  } catch (err) {
    next(err);
  }
};

export const crear = (req, res, next) => {
  try {
    const colaboradora = colaboradoraService.crearColaboradora(req.body);
    res.status(201).json(colaboradoraDTO.desde(colaboradora));
  } catch (err) {
    next(err);
  }
};
