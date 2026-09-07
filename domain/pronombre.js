import { TipoPronombre } from './enums';

class Pronombre {
  constructor({ pronombre, otro_pronombre = null }) {
    this.pronombre = pronombre;
    this.otro_pronombre = otro_pronombre;
  }

  esOtroPronombre() {
    return this.pronombre === TipoPronombre.OTRO;
  }
}

export default Pronombre;