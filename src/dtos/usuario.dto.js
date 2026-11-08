// Nunca incluye el hash de la contraseña. El email solo se le devuelve al propio usuario (/auth/yo,
// login y registro): no se expone en ningún listado, porque rompería el anonimato de las colaboradoras.
export const desde = (usuario) => ({
  id: usuario.id,
  email: usuario.email,
  rol: usuario.rol,
  colectivoId: usuario.colectivoId,
  colaboradoraId: usuario.colaboradoraId,
});
