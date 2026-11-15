export const ubicacionADTO = (ubicacion) => ({
  provincia: { id: ubicacion.provinciaId, nombre: ubicacion.provinciaNombre },
  municipio: ubicacion.municipioId
    ? { id: ubicacion.municipioId, nombre: ubicacion.municipioNombre }
    : null,
  localidad: { id: ubicacion.localidadId, nombre: ubicacion.localidadNombre },
});

export const desde = (colectivo) => ({
  id: colectivo.id,
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  tipoColectivo: colectivo.tipoColectivo,
  ubicacion: colectivo.ubicacion ? ubicacionADTO(colectivo.ubicacion) : null,
  alcanceNacional: colectivo.ubicacion?.esNacional() ?? true,
});

export const desdeLista = (colectivos) => colectivos.map(desde);
