import * as colectivoService from '../services/colectivo.service.js';
import * as colectivoDTO from '../dtos/colectivo.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColectivoSchema } from '../schemas/colectivo.schema.js';

export const listar = (req, res) => {
  res.status(200).json(colectivoDTO.desdeLista(colectivoService.listarColectivos()));
};

export const obtener = (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colectivo = colectivoService.obtenerColectivo(id);
  res.status(200).json(colectivoDTO.desde(colectivo));
};

export const crear = (req, res) => {
  const datosColectivo = crearColectivoSchema.parse(req.body);
  const colectivo = colectivoService.crearColectivo(datosColectivo);
  res.status(201).json(colectivoDTO.desde(colectivo));
};
