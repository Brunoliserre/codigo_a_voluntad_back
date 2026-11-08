import jwt from 'jsonwebtoken';
import { duracionTokenSegundos, jwtSecret } from '../config/auth.js';

export const firmar = (usuario) =>
  jwt.sign(
    {
      sub: usuario.id,
      rol: usuario.rol,
      colectivoId: usuario.colectivoId,
      colaboradoraId: usuario.colaboradoraId,
    },
    jwtSecret(),
    { algorithm: 'HS256', expiresIn: duracionTokenSegundos() }
  );

// Lanza si la firma no coincide (alguien editó el payload) o si venció.
// algorithms: ['HS256'] explícito evita el ataque de cambiar alg a "none".
export const verificar = (token) => {
  const payload = jwt.verify(token, jwtSecret(), { algorithms: ['HS256'] });

  return {
    id: payload.sub,
    rol: payload.rol,
    colectivoId: payload.colectivoId ?? null,
    colaboradoraId: payload.colaboradoraId ?? null,
  };
};
