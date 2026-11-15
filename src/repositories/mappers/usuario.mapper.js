import { Usuario } from '../../domain/usuario/usuario.js';

export const aDocumento = (usuario) => ({
  id: usuario.id,
  email: usuario.email,
  passwordHash: usuario.passwordHash,
  rol: usuario.rol,
  colectivoId: usuario.colectivoId,
  colaboradoraId: usuario.colaboradoraId,
  fechaAlta: usuario.fechaAlta,
});

export const aEntidad = (doc) =>
  new Usuario({
    id: doc.id,
    email: doc.email,
    passwordHash: doc.passwordHash,
    rol: doc.rol,
    colectivoId: doc.colectivoId,
    colaboradoraId: doc.colaboradoraId,
    fechaAlta: doc.fechaAlta,
  });
