export const desde = (habilidad) => ({
  id: habilidad.id,
  titulo: habilidad.titulo,
  codigo: habilidad.codigo,
  descripcion: habilidad.descripcion,
});

export const desdeLista = (habilidades) => habilidades.map(desde);
