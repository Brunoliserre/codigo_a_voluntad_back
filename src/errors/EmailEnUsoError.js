import { AppError } from './AppError.js';
import { Codigo } from './codigos.js';

export class EmailEnUsoError extends AppError {
  constructor(email) {
    super(`Ya existe una cuenta con el email ${email}`, 409, Codigo.EMAIL_EN_USO);
    this.email = email;
  }
}
