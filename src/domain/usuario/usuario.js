import { randomUUID } from 'node:crypto';
import { Rol } from './rol.js';

// - Un colectivo puede tener varios usuarios (todos con el mismo rol), así queda registrado qué
//   persona hizo cada cosa. Por eso el vínculo está acá (colectivoId) y no en Colectivo.
// - El admin no representa a ningún perfil.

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

  esDelColectivo(colectivoId) {
    return this.rol === Rol.COLECTIVO && this.colectivoId === colectivoId;
  }

  esLaColaboradora(colaboradoraId) {
    return this.rol === Rol.COLABORADORA && this.colaboradoraId === colaboradoraId;
  }
}
