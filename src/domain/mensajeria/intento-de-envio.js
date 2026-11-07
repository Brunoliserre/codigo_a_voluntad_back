import { EstadoDeEnvio } from './estado-de-envio.js';

// Solo guarda el tipo de medio, nunca su valor: el contacto de la colaboradora es privado
export class IntentoDeEnvio {
  constructor({ tipoMedio, estado, fecha = new Date() }) {
    this.tipoMedio = tipoMedio;
    this.estado = estado;
    this.fecha = fecha;
  }

  fueExitoso() {
    return this.estado === EstadoDeEnvio.ENVIADO;
  }
}
