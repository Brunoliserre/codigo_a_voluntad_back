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

// Quien tiene una colaboración ACEPTADA participa del proyecto, y quien la tiene FINALIZADA participó.
// Son las colaboraciones que figuran públicamente (en el proyecto y en el historial de la persona):
// una postulación pendiente, rechazada o cancelada queda entre la persona y el colectivo
export const ESTADOS_DE_PARTICIPACION = Object.freeze([
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.FINALIZADA,
]);

// Quién dio la baja de una colaboración aceptada
export const OrigenBaja = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
});
