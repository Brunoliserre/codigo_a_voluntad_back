import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

// Otro pedido guardó el proyecto desde que este lo leyó (por ejemplo, lo finalizó mientras este le
// agregaba un logro). No se pisa ese cambio: el cliente vuelve a cargar el proyecto y reintenta
export class ProyectoModificadoError extends AppError {
  constructor(id) {
    super(
      `El proyecto con el id ${id} cambió mientras se procesaba el pedido: volvé a cargarlo y reintentá`,
      409,
      Codigo.PROYECTO_MODIFICADO
    );
  }
}
