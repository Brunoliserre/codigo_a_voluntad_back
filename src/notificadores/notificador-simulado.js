import { ServicioExternoError } from '../errors/ServicioExternoError.js';

// Quedan visibles solo el comienzo y el final: el contacto de la colaboradora es privado
export const enmascarar = (valor) => {
  const [local, dominio] = valor.split('@');
  return dominio ? `${local[0]}***@${dominio}` : `***${valor.slice(-3)}`;
};

// Se lee en cada envío (no al importar) para poder cambiarla en tests y en la demo
const tiposQueFallan = () =>
  (process.env.NOTIFICADOR_FALLAN ?? '')
    .split(',')
    .map((tipo) => tipo.trim().toUpperCase())
    .filter(Boolean);

export const crearNotificadorSimulado = (tipo) => ({
  tipo,
  enviar: async ({ medio, texto }) => {
    if (tiposQueFallan().includes(tipo)) {
      throw new ServicioExternoError(`Falló el envío simulado por ${tipo}`);
    }
    console.log(`[SIMULADO] ${tipo} -> ${enmascarar(medio.valor)} (${texto.length} caracteres)`);
  },
});
