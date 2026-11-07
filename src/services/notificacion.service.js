import { notificadorPara } from '../notificadores/index.js';
import { IntentoDeEnvio } from '../domain/mensajeria/intento-de-envio.js';
import { EstadoDeEnvio } from '../domain/mensajeria/estado-de-envio.js';

const intentarEnvio = async (medio, texto) => {
  try {
    await notificadorPara(medio.tipo).enviar({ medio, texto });
    return true;
  } catch (error) {
    console.warn(`[NOTIFICACION] Falló el envío por ${medio.tipo}: ${error.message}`);
    return false;
  }
};

// Prueba los medios de uno en uno y corta en el primero que funciona. No lanza nunca:
// un fallo externo no puede tirar abajo el mensaje interno. Validar el consentimiento y la
// existencia de medios es responsabilidad de quien la llama.
export const replicarPorMedioExterno = async (colaboradora, mensaje) => {
  for (const medio of colaboradora.mediosEnOrdenDeEnvio()) {
    const enviado = await intentarEnvio(medio, mensaje.contenido);

    mensaje.registrarIntento(
      new IntentoDeEnvio({
        tipoMedio: medio.tipo,
        estado: enviado ? EstadoDeEnvio.ENVIADO : EstadoDeEnvio.FALLIDO,
      })
    );

    if (enviado) break;
  }

  return mensaje.estadoEntregaExterna();
};
