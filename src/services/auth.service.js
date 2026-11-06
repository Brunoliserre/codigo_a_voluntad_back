import bcrypt from 'bcryptjs';
import * as usuariosRepo from '../repositories/usuario.repository.js';
import * as colaboradoraService from './colaboradora.service.js';
import * as colectivoService from './colectivo.service.js';
import { Usuario } from '../domain/usuario/usuario.js';
import { Rol } from '../domain/usuario/rol.js';
import { EmailEnUsoError } from '../errors/EmailEnUsoError.js';
import { CredencialesInvalidasError } from '../errors/CredencialesInvalidasError.js';
import { NoAutenticadoError } from '../errors/NoAutenticadoError.js';

// En la base va el hash (bcrypt), nunca la contraseña
const RONDAS_BCRYPT = 10;

const verificarEmailLibre = async (email) => {
  if (await usuariosRepo.findByEmail(email)) throw new EmailEnUsoError(email);
};

// Crea solo la cuenta. Lo usa el registro (después de crear el perfil) y el seed (admin y miembros
// extra de un colectivo)
export const crearUsuario = async ({
  email,
  password,
  rol,
  colectivoId = null,
  colaboradoraId = null,
}) => {
  await verificarEmailLibre(email);
  const passwordHash = await bcrypt.hash(password, RONDAS_BCRYPT);
  return usuariosRepo.save(new Usuario({ email, passwordHash, rol, colectivoId, colaboradoraId }));
};

// El registro crea la cuenta y el perfil juntos: no queda un colectivo o una colaboradora sin cuenta,
// ni una cuenta sin perfil. El email se verifica antes de crear el perfil para no dejar perfiles
// huérfanos en el caso común (el índice único de email cubre la carrera entre dos registros).
export const registrar = async ({ email, password, tipo, colaboradora, colectivo }) => {
  await verificarEmailLibre(email);

  if (tipo === Rol.COLABORADORA) {
    const perfil = await colaboradoraService.crearColaboradora(colaboradora);
    return crearUsuario({ email, password, rol: Rol.COLABORADORA, colaboradoraId: perfil.id });
  }

  const perfil = await colectivoService.crearColectivo(colectivo);
  return crearUsuario({ email, password, rol: Rol.COLECTIVO, colectivoId: perfil.id });
};

// Si el email no existe igual se calcula un hash, para que la respuesta tarde lo mismo y no delate
// qué emails están registrados. Se calcula una sola vez, la primera vez que hace falta.
let hashDeRelleno = null;
const relleno = async () => (hashDeRelleno ??= await bcrypt.hash('relleno', RONDAS_BCRYPT));

export const login = async ({ email, password }) => {
  const usuario = await usuariosRepo.findByEmail(email);
  const valida = await bcrypt.compare(password, usuario?.passwordHash ?? (await relleno()));

  if (!usuario || !valida) throw new CredencialesInvalidasError();
  return usuario;
};

// Para /auth/yo: el token es válido pero la cuenta pudo haberse borrado después de emitirlo
export const obtenerUsuario = async (id) => {
  const usuario = await usuariosRepo.findById(id);
  if (!usuario) throw new NoAutenticadoError('La cuenta ya no existe');
  return usuario;
};
