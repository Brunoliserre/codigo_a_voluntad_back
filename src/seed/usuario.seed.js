import * as authService from '../services/auth.service.js';
import { Rol } from '../domain/usuario/rol.js';

// Cuentas mínimas para que la seed de mensajes tenga remitentes. Todas usan la misma contraseña.
// (Nico: la tarea "seed con usuarios de demo" puede partir de acá y sumar las que falten)
export const PASSWORD_DEMO = 'demo1234';

const crear = (datos) => authService.crearUsuario({ password: PASSWORD_DEMO, ...datos });

export const seedUsuarios = async (
  { comedor, almas },
  { devAnonima, devSinMatch, devSoloInterna, lucia, martin }
) => {
  const admin = await crear({ email: 'admin@codigoavoluntad.org', rol: Rol.ADMIN });

  // Dos cuentas para el mismo colectivo: muestra que cada persona del equipo entra con la suya
  const comedorLaura = await crear({
    email: 'laura@comedoralegre.org',
    rol: Rol.COLECTIVO,
    colectivoId: comedor.id,
  });
  const comedorMarcos = await crear({
    email: 'marcos@comedoralegre.org',
    rol: Rol.COLECTIVO,
    colectivoId: comedor.id,
  });
  const almasEquipo = await crear({
    email: 'equipo@almascaritativas.org',
    rol: Rol.COLECTIVO,
    colectivoId: almas.id,
  });

  await crear({
    email: 'devanonima@mail.com',
    rol: Rol.COLABORADORA,
    colaboradoraId: devAnonima.id,
  });
  await crear({
    email: 'ana.perez@mail.com',
    rol: Rol.COLABORADORA,
    colaboradoraId: devSinMatch.id,
  });
  await crear({
    email: 'solointerna@mail.com',
    rol: Rol.COLABORADORA,
    colaboradoraId: devSoloInterna.id,
  });

  await crear({
    email: 'lucia.gomez@mail.com',
    rol: Rol.COLABORADORA,
    colaboradoraId: lucia.id,
  });

  await crear({
    email: 'martin.ruiz@mail.com',
    rol: Rol.COLABORADORA,
    colaboradoraId: martin.id,
  });

  return { admin, comedorLaura, comedorMarcos, almasEquipo };
};
