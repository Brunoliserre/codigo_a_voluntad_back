import { randomUUID } from 'node:crypto';
import { Rol } from './rol.js';

// La cuenta con la que alguien entra a la plataforma. No guarda datos del perfil: esos siguen en
// Colectivo y Colaboradora. Usuario solo dice quién es (email + contraseña) y a qué perfil representa.
//
// - Un colectivo puede tener varios usuarios (todos con el mismo rol), así queda registrado qué
//   persona hizo cada cosa. Por eso el vínculo está acá (colectivoId) y no en Colectivo.
// - Una colaboradora tiene un único usuario.
// - El admin no representa a ningún perfil.
//
// El id es de dominio (UUID), como propone la rama fix/ids-de-dominio: no depende del _id de Mongo.
export class Usuario {
  constructor({
    id = randomUUID(),
    email = null,
    passwordHash = null,
    rol,
    colectivoId = null,
    colaboradoraId = null,
    fechaAlta = new Date(),
  }) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.rol = rol;
    this.colectivoId = colectivoId;
    this.colaboradoraId = colaboradoraId;
    this.fechaAlta = fechaAlta;
  }

  esAdmin() {
    return this.rol === Rol.ADMIN;
  }

  // ¿Actúa en nombre de este colectivo?
  esDelColectivo(colectivoId) {
    return this.rol === Rol.COLECTIVO && this.colectivoId === colectivoId;
  }

  // ¿Es la cuenta de esta colaboradora?
  esLaColaboradora(colaboradoraId) {
    return this.rol === Rol.COLABORADORA && this.colaboradoraId === colaboradoraId;
  }
}
