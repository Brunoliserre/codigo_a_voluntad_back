import * as colectivoService from '../services/colectivo.service.js';
import * as colectivoDTO from '../dtos/colectivo.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColectivoSchema } from '../schemas/colectivo.schema.js';

// Los handlers devuelven la Promise: así Express 5 deriva al errorHandler si se rechaza
export const listar = (req, res) =>
  colectivoService.listarColectivos().then((colectivos) => {
    res.status(200).json(colectivoDTO.desdeLista(colectivos));
  });

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  return colectivoService.obtenerColectivo(id).then((colectivo) => {
    res.status(200).json(colectivoDTO.desde(colectivo));
  });
};

export const crear = (req, res) => {
  const datosColectivo = crearColectivoSchema.parse(req.body);
  return colectivoService.crearColectivo(datosColectivo).then((colectivo) => {
    res.status(201).json(colectivoDTO.desde(colectivo));
  });
};
