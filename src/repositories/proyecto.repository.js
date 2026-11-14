import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';
import { Estado } from '../domain/proyecto/estado.js';
import { contieneTexto } from './texto.js';

const POBLAR = ['perfiles.habilidadesRequeridas', 'perfiles.habilidadesOpcionales'];

// La misma regla que Proyecto#aceptaPostulaciones(hoy), resuelta en la base para que la paginación
// y el total salgan bien. busquedaHasta: null también encuentra los documentos sin el campo
const aceptaPostulacionesEn = (hoy) => ({
  estado: Estado.ACTIVO,
  busquedaAbierta: true,
  $or: [{ busquedaHasta: null }, { busquedaHasta: { $gte: hoy } }],
});

// Con habilidadIds se quedan solo los que requieren al menos una de esas habilidades en algún perfil.
// Con colectivoId, solo los de ese colectivo. Con aceptaPostulaciones, los que hoy reciben
// postulaciones (true) o los que no (false). Con q, los que tienen ese texto en el título o la
// descripción. Las condiciones van en un $and para que estado y la
// regla de la convocatoria no se pisen en la misma clave
const filtroDe = ({
  q,
  habilidadIds,
  estado,
  colectivoId,
  aceptaPostulaciones,
  hoy = new Date(),
} = {}) => {
  const condiciones = [];
  if (q) condiciones.push(contieneTexto(['titulo', 'descripcion'], q));
  if (habilidadIds) {
    condiciones.push({ 'perfiles.habilidadesRequeridasIds': { $in: habilidadIds } });
  }
  if (estado) condiciones.push({ estado });
  if (colectivoId) condiciones.push({ colectivoId });
  if (aceptaPostulaciones !== undefined) {
    const regla = aceptaPostulacionesEn(hoy);
    condiciones.push(aceptaPostulaciones ? regla : { $nor: [regla] });
  }
  return condiciones.length > 0 ? { $and: condiciones } : {};
};

// Con limite devuelve solo esa página. Se ordena por _id (orden de alta, interno de Mongo) para que
// las páginas no se mezclen: nunca sale de esta capa.
export const findAll = async ({ pagina = 1, limite, ...filtros } = {}) => {
  let consulta = ProyectoModel.find(filtroDe(filtros)).sort({ _id: 1 });
  if (limite) consulta = consulta.skip((pagina - 1) * limite).limit(limite);

  const docs = await consulta.populate(POBLAR);
  return docs.map(aEntidad);
};

// Cuántos proyectos cumplen el filtro en total, sin paginar
export const count = async (filtros = {}) => ProyectoModel.countDocuments(filtroDe(filtros));

export const findByIds = async (ids) => {
  const docs = await ProyectoModel.find({ id: { $in: ids } }).populate(POBLAR);
  return docs.map(aEntidad);
};

export const findById = async (id) => {
  const doc = await ProyectoModel.findOne({ id }).populate(POBLAR);
  return doc ? aEntidad(doc) : null;
};

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (proyecto) => {
  await ProyectoModel.updateOne({ id: proyecto.id }, aDocumento(proyecto), {
    upsert: true,
    runValidators: true,
  });
  return proyecto;
};

export const _reset = async () => ProyectoModel.deleteMany({});
