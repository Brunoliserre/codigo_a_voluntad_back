// Una colaboración nace como postulación PENDIENTE. El colectivo la ACEPTA o la RECHAZA, y la
// persona puede CANCELARLA mientras está pendiente. Una ACEPTADA termina FINALIZADA cuando alguna
// de las dos partes da la baja. RECHAZADA, FINALIZADA y CANCELADA son estados finales.
export const EstadoColaboracion = Object.freeze({
  PENDIENTE: 'PENDIENTE',
  ACEPTADA: 'ACEPTADA',
  RECHAZADA: 'RECHAZADA',
  FINALIZADA: 'FINALIZADA',
  CANCELADA: 'CANCELADA',
});

export const ESTADOS_DE_PARTICIPACION = Object.freeze([
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.FINALIZADA,
]);

// Quién dio la baja de una colaboración aceptada
export const OrigenBaja = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
});
