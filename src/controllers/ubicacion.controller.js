import * as ubicacionesService from '../services/ubicaciones.service.js';
import * as ubicacionDTO from '../dtos/ubicacion.dto.js';
import { provinciaParamsSchema } from '../schemas/id.schema.js';

export const listarProvincias = (req, res) => {
  const provincias = ubicacionesService.listarProvincias();
  res.status(200).json(ubicacionDTO.provinciasDesdeLista(provincias));
};

export const listarLocalidades = (req, res) => {
  const { provinciaId } = provinciaParamsSchema.parse(req.params);
  const localidades = ubicacionesService.listarLocalidades(provinciaId);
  res.status(200).json(ubicacionDTO.localidadesDesdeLista(localidades));
};
