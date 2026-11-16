import * as cifrasService from '../services/cifras.service.js';
import * as cifrasDTO from '../dtos/cifras.dto.js';

export const obtener = async (req, res) => {
  const cifras = await cifrasService.obtenerCifras();
  res.status(200).json(cifrasDTO.desde(cifras));
};
