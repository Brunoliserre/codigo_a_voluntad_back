import * as mensajeService from '../services/mensaje-interno.service.js';
import * as mensajeDTO from '../dtos/mensaje-interno.dto.js';
import { desdePagina } from '../dtos/pagina.dto.js';
import {
  mensajesParamsSchema,
  mensajeParamsSchema,
  enviarMensajeSchema,
  listarMensajesQuerySchema,
  actualizarLeidoSchema,
  contarNoLeidosQuerySchema,
} from '../schemas/mensaje-interno.schema.js';

export const enviar = async (req, res) => {
  const { id } = mensajesParamsSchema.parse(req.params);
  const datosMensaje = enviarMensajeSchema.parse(req.body);
  // El remitente no viene en el body: es el usuario de la sesión (requiereRol ya garantizó que hay uno)
  const mensaje = await mensajeService.enviarMensaje(id, datosMensaje, req.usuario);
  res.status(201).json(mensajeDTO.desde(mensaje));
};

export const listar = async (req, res) => {
  const { id } = mensajesParamsSchema.parse(req.params);
  const filtros = listarMensajesQuerySchema.parse(req.query);
  const pagina = await mensajeService.listarMensajes(id, filtros);
  res.status(200).json(desdePagina(pagina, mensajeDTO.desde));
};

export const contarNoLeidos = async (req, res) => {
  const { id } = mensajesParamsSchema.parse(req.params);
  contarNoLeidosQuerySchema.parse(req.query);
  const conteo = await mensajeService.contarNoLeidos(id);
  res.status(200).json(conteo);
};

export const actualizarLeido = async (req, res) => {
  const { id, mensajeId } = mensajeParamsSchema.parse(req.params);
  const { leido } = actualizarLeidoSchema.parse(req.body);
  const mensaje = await mensajeService.actualizarLeido(id, mensajeId, leido);
  res.status(200).json(mensajeDTO.desde(mensaje));
};
