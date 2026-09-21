import * as colaboradoraService from '../services/colaboradora.service.js';
import * as colaboradoraDTO from '../dtos/colaboradora.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColaboradoraSchema } from '../schemas/colaboradora.schema.js';

export const listar = (req, res) => {
  res.status(200).json(colaboradoraDTO.desdeLista(colaboradoraService.listarColaboradoras()));
};

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboradora = colaboradoraService.obtenerColaboradora(id);
  res.status(200).json(colaboradoraDTO.desde(colaboradora));
};

export const crear = (req, res) => {
  const datosColaboradora = crearColaboradoraSchema.parse(req.body);
  return colaboradoraService.crearColaboradora(datosColaboradora).then((colaboradora) => {
    res.status(201).json(colaboradoraDTO.desde(colaboradora));
  });
};
