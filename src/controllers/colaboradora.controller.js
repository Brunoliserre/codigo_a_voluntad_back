import * as colaboradoraService from '../services/colaboradora.service.js';
import * as colaboradoraDTO from '../dtos/colaboradora.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColaboradoraSchema } from '../schemas/colaboradora.schema.js';

// Los handlers devuelven la Promise: así Express 5 deriva al errorHandler si se rechaza
export const listar = (req, res) =>
  colaboradoraService.listarColaboradoras().then((colaboradoras) => {
    res.status(200).json(colaboradoraDTO.desdeLista(colaboradoras));
  });

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  return colaboradoraService.obtenerColaboradora(id).then((colaboradora) => {
    res.status(200).json(colaboradoraDTO.desde(colaboradora));
  });
};

export const crear = (req, res) => {
  const datosColaboradora = crearColaboradoraSchema.parse(req.body);
  return colaboradoraService.crearColaboradora(datosColaboradora).then((colaboradora) => {
    res.status(201).json(colaboradoraDTO.desde(colaboradora));
  });
};
