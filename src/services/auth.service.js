import bcrypt from 'bcryptjs';
import * as usuariosRepo from '../repositories/usuario.repository.js';
import * as colaboradoraService from './colaboradora.service.js';
import * as colectivoService from './colectivo.service.js';
import { Usuario } from '../domain/usuario/usuario.js';
import { Rol } from '../domain/usuario/rol.js';
import { EmailEnUsoError } from '../errors/EmailEnUsoError.js';
import { CredencialesInvalidasError } from '../errors/CredencialesInvalidasError.js';
import { NoAutenticadoError } from '../errors/NoAutenticadoError.js';

const RONDAS_BCRYPT = 10;

// No reemplaza al chequeo del registro: entre la pregunta y el alta otra persona puede tomar el email, 
// y el 409 de POST /auth/registro sigue siendo la última palabra
export const emailDisponible = async (email) => !(await usuariosRepo.findByEmail(email));

const verificarEmailLibre = async (email) => {
  if (!(await emailDisponible(email))) throw new EmailEnUsoError(email);
};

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

export const registrar = async ({ email, password, tipo, colaboradora, colectivo }) => {
  await verificarEmailLibre(email);

  if (tipo === Rol.COLABORADORA) {
    const perfil = await colaboradoraService.crearColaboradora(colaboradora);
    return crearUsuario({ email, password, rol: Rol.COLABORADORA, colaboradoraId: perfil.id });
  }

  const perfil = await colectivoService.crearColectivo(colectivo);
  return crearUsuario({ email, password, rol: Rol.COLECTIVO, colectivoId: perfil.id });
};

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
