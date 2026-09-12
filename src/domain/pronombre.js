import { TipoPronombre } from './enums.js';

export class Pronombre {
  constructor({ pronombre, otroPronombre = null }) {
    this.pronombre = pronombre;
    this.otroPronombre = otroPronombre;
  }

  esOtroPronombre() {
    return this.pronombre === TipoPronombre.OTRO;
  }
}