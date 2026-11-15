import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';
import { Estado } from '../domain/proyecto/estado.js';
import { paginar, sentidoDe } from './paginacion.js';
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
// Con colectivoId, solo los de ese colectivo; con colectivoIds, los de cualquiera de esos. Con aceptaPostulaciones, los que hoy reciben
// postulaciones (true) o los que no (false). Con q, los que tienen ese texto en el título o la
// descripción. Las condiciones van en un $and para que estado y la
// regla de la convocatoria no se pisen en la misma clave
const filtroDe = ({
  q,
  habilidadIds,
  estado,
  colectivoId,
  colectivoIds,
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
  if (colectivoIds) condiciones.push({ colectivoId: { $in: colectivoIds } });
  if (aceptaPostulaciones !== undefined) {
    const regla = aceptaPostulacionesEn(hoy);
    condiciones.push(aceptaPostulaciones ? regla : { $nor: [regla] });
  }
  return condiciones.length > 0 ? { $and: condiciones } : {};
};

// Con limite devuelve solo esa página. Se ordena por _id según `orden` (ver paginacion.js).
export const findAll = async ({ pagina = 1, limite, orden, ...filtros } = {}) => {
  const consulta = paginar(ProyectoModel.find(filtroDe(filtros)).sort({ _id: sentidoDe(orden) }), {
    pagina,
    limite,
  });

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

const CLAVE_DUPLICADA = 11000;

// Upsert por id de dominio con control de concurrencia optimista: se guarda solo si en Mongo sigue la
// versión que se leyó, y cada guardado la sube en uno. Si otro pedido guardó el proyecto en el medio,
// no se lo pisa y devuelve false.
// Un proyecto nuevo (versión 0) todavía no tiene documento y el upsert lo crea. Si el documento existe
// con otra versión, el upsert intenta insertar un id repetido y el índice único lo impide: es el
// mismo conflicto. Un documento guardado antes de que existiera la versión no tiene el campo y
// cuenta como versión 0 ($in con null)
export const save = async (proyecto) => {
  const versionLeida = proyecto.version === 0 ? { $in: [0, null] } : proyecto.version;
  try {
    await ProyectoModel.updateOne(
      { id: proyecto.id, version: versionLeida },
      { ...aDocumento(proyecto), version: proyecto.version + 1 },
      { upsert: true, runValidators: true }
    );
  } catch (error) {
    if (error?.code === CLAVE_DUPLICADA) return false;
    throw error;
  }
  proyecto.version += 1;
  return true;
};

export const _reset = async () => ProyectoModel.deleteMany({});
