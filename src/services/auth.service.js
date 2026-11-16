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
  const usuario = await usuariosRepo.save(
    new Usuario({ email, passwordHash, rol, colectivoId, colaboradoraId })
  );
  // null: otro registro con el mismo email se guardó entre la verificación y el guardado
  if (!usuario) throw new EmailEnUsoError(email);
  return usuario;
};

const PERFIL_POR_ROL = {
  [Rol.COLABORADORA]: {
    crear: (datos) => colaboradoraService.crearColaboradora(datos),
    eliminar: (id) => colaboradoraService.eliminarColaboradora(id),
    vinculo: (perfil) => ({ colaboradoraId: perfil.id }),
  },
  [Rol.COLECTIVO]: {
    crear: (datos) => colectivoService.crearColectivo(datos),
    eliminar: (id) => colectivoService.eliminarColectivo(id),
    vinculo: (perfil) => ({ colectivoId: perfil.id }),
  },
};

// Primero el perfil y después la cuenta. Si la cuenta no se puede crear (por ejemplo, otro registro simultáneo
// con el mismo email), se borra el perfil recién creado: sin eso quedaría un perfil huérfano, sin cuenta que lo
// use. Si también falla ese borrado, se registra y se informa el error original
export const registrar = async ({ email, password, tipo, colaboradora, colectivo }) => {
  await verificarEmailLibre(email);

  const perfiles = PERFIL_POR_ROL[tipo];
  const perfil = await perfiles.crear(tipo === Rol.COLABORADORA ? colaboradora : colectivo);
  try {
    return await crearUsuario({ email, password, rol: tipo, ...perfiles.vinculo(perfil) });
  } catch (error) {
    await perfiles.eliminar(perfil.id).catch((errorAlBorrar) => {
      console.error(
        `No se pudo borrar el perfil ${perfil.id} de un registro fallido`,
        errorAlBorrar
      );
    });
    throw error;
  }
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
