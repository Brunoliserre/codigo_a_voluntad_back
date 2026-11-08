export const provinciaDesde = (provincia) => ({
  id: String(provincia.id),
  nombre: provincia.nombre,
});

export const localidadDesde = (localidad) => ({
  id: String(localidad.id),
  nombre: localidad.nombre,
  municipio: localidad.municipio
    ? { id: String(localidad.municipio.id), nombre: localidad.municipio.nombre }
    : null,
});

export const provinciasDesdeLista = (provincias) => provincias.map(provinciaDesde);

export const localidadesDesdeLista = (localidades) => localidades.map(localidadDesde);
