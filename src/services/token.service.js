import jwt from 'jsonwebtoken';
import { duracionTokenSegundos, jwtSecret } from '../config/auth.js';
import { Usuario } from '../domain/usuario/usuario.js';

// Stateless: el servidor no guarda nada. Los datos del usuario viajan en el token firmado y en cada
// request solo se verifica la firma. El payload es público (cualquiera lo puede leer), así que lleva
// lo mínimo para saber quién es y qué puede hacer: id (sub), rol y el perfil que representa.
// Nunca datos sensibles.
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

  // Se arma un Usuario con lo que trae el token, para usar sus reglas (esDelColectivo, etc.)
  // sin ir a la base. No tiene email ni hash: no viajan en el token.
  return new Usuario({
    id: payload.sub,
    rol: payload.rol,
    colectivoId: payload.colectivoId ?? null,
    colaboradoraId: payload.colaboradoraId ?? null,
  });
};
