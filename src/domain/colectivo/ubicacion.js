export class Ubicacion {
  constructor({
    provinciaId = null,
    provinciaNombre = null,
    localidadId = null,
    localidadNombre = null,
    municipioId = null,
    municipioNombre = null,
  }) {
    this.provinciaId = provinciaId;
    this.provinciaNombre = provinciaNombre;
    this.localidadId = localidadId;
    this.localidadNombre = localidadNombre;
    this.municipioId = municipioId;
    this.municipioNombre = municipioNombre;
  }

  esNacional() {
    return this.provinciaId === null;
  }
}
