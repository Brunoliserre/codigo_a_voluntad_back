// Qué tipo de cuenta es. El rol no se elige libremente: COLECTIVO y COLABORADORA salen del registro
// y ADMIN solo se crea por seed (es quien precarga las habilidades)
export const Rol = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
  ADMIN: 'ADMIN',
});
