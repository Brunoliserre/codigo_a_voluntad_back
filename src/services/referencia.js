import { NotFoundError } from '../errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../errors/ReferenciaInexistenteError.js';

// Para los ids que vienen en el body: convierte el 404 de la búsqueda en un 422 conservando su mensaje
export const comoReferencia = async (buscar) => {
  try {
    return await buscar();
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw new ReferenciaInexistenteError(error.message);
    }
    throw error;
  }
};
