export const desde = (colectivo) => ({
  id: colectivo.id,
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  ubicacion: colectivo.ubicacion,
  tipoColectivo: colectivo.tipoColectivo,
  proyectos: colectivo.proyectos.map((p) => ({
    id: p.id,
    titulo: p.titulo,
    estado: p.estado,
  })),
});

export const desdeLista = (colectivos) => colectivos.map(desde);
