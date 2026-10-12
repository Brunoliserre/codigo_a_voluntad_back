import * as colectivoService from '../services/colectivo.service.js';
import * as colectivoDTO from '../dtos/colectivo.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import { crearColectivoSchema } from '../schemas/colectivo.schema.js';

export const listar = async (req, res) => {
  const colectivos = await colectivoService.listarColectivos();
  res.status(200).json(colectivoDTO.desdeLista(colectivos));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colectivo = await colectivoService.obtenerColectivo(id);
  res.status(200).json(colectivoDTO.desde(colectivo));
};

export const crear = async (req, res) => {
  const datosColectivo = crearColectivoSchema.parse(req.body);
  const colectivo = await colectivoService.crearColectivo(datosColectivo);
  res.location(`${req.baseUrl}/${colectivo.id}`);
  res.status(201).json(colectivoDTO.desde(colectivo));
};