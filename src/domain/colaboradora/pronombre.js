import { TipoPronombre } from './tipo-pronombre';

export class Pronombre {
  constructor({ pronombre, otroPronombre = null }) {
    this.pronombre = pronombre;
    this.otroPronombre = otroPronombre;
  }

  esOtroPronombre() {
    return this.pronombre === TipoPronombre.OTRO;
  }
}
