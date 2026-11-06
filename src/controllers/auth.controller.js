import * as authService from '../services/auth.service.js';
import * as tokenService from '../services/token.service.js';
import * as usuarioDTO from '../dtos/usuario.dto.js';
import { registroSchema, loginSchema } from '../schemas/auth.schema.js';
import { NOMBRE_COOKIE, cookieOptions } from '../config/auth.js';

// Firma el JWT y lo deja en la cookie httpOnly: desde ahí el navegador lo manda solo en cada request
const ponerToken = (res, usuario) => {
  res.cookie(NOMBRE_COOKIE, tokenService.firmar(usuario), cookieOptions());
};

// Después de registrarse queda logueado: el front no necesita pedir el login aparte
export const registro = async (req, res) => {
  const datos = registroSchema.parse(req.body);
  const usuario = await authService.registrar(datos);
  ponerToken(res, usuario);
  res.status(201).json(usuarioDTO.desde(usuario));
};

export const login = async (req, res) => {
  const credenciales = loginSchema.parse(req.body);
  const usuario = await authService.login(credenciales);
  ponerToken(res, usuario);
  res.status(200).json(usuarioDTO.desde(usuario));
};

// El front no puede leer la cookie (es httpOnly): para saber quién está logueado pregunta acá.
// La autenticación ya la resolvió el middleware con el token; acá se lee la cuenta para devolver
// los mismos datos que el login (el email no viaja en el token)
export const yo = async (req, res) => {
  const usuario = await authService.obtenerUsuario(req.usuario.id);
  res.status(200).json(usuarioDTO.desde(usuario));
};

// Stateless: el servidor no tiene nada que borrar. El logout borra la cookie y el token deja de
// servir cuando vence (exp)
export const logout = async (req, res) => {
  res.clearCookie(NOMBRE_COOKIE, cookieOptions());
  res.sendStatus(204);
};
