import * as colaboradoraService from '../services/colaboradora.service.js';
import * as colaboradoraDTO from '../dtos/colaboradora.dto.js';
import { desdePagina } from '../dtos/pagina.dto.js';
import { idParamsSchema } from '../schemas/id.schema.js';
import {
  crearColaboradoraSchema,
  actualizarColaboradoraSchema,
  buscarColaboradorasQuerySchema,
} from '../schemas/colaboradora.schema.js';

export const listar = async (req, res) => {
  const filtros = buscarColaboradorasQuerySchema.parse(req.query);
  const pagina = await colaboradoraService.listarColaboradoras(filtros);
  res.status(200).json(desdePagina(pagina, colaboradoraDTO.desde));
};

export const obtener = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboradora = await colaboradoraService.obtenerColaboradoraConColaboraciones(id);
  res.status(200).json(colaboradoraDTO.desde(colaboradora));
};

// requiereSesion garantiza que hay usuario; si puede ver el contacto lo decide el service
export const obtenerContacto = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const colaboradora = await colaboradoraService.obtenerContacto(id, req.usuario);
  res.status(200).json(colaboradoraDTO.desdeContacto(colaboradora));
};

export const crear = async (req, res) => {
  const datosColaboradora = crearColaboradoraSchema.parse(req.body);
  const colaboradora = await colaboradoraService.crearColaboradora(datosColaboradora);
  res.status(201).json(colaboradoraDTO.desde(colaboradora));
};

export const actualizar = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const cambios = actualizarColaboradoraSchema.parse(req.body);
  const colaboradora = await colaboradoraService.actualizarPreferencias(id, cambios);
  res.status(200).json(colaboradoraDTO.desde(colaboradora));
};
