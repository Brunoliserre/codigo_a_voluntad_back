import { ProyectoModel } from './schemas/proyecto.schema.js';
import { aDocumento, aEntidad } from './mappers/proyecto.mapper.js';
import { Estado } from '../domain/proyecto/estado.js';
import { paginar, sentidoDe } from './paginacion.js';
import { contieneTexto } from './texto.js';

const POBLAR = ['perfiles.habilidadesRequeridas', 'perfiles.habilidadesOpcionales'];

// La misma regla que Proyecto#aceptaPostulaciones(hoy), resuelta en la base para que la paginación
// y el total salgan bien: el proyecto está activo y algún perfil tiene la búsqueda abierta y en fecha.
// busquedaHasta: null también encuentra los perfiles sin el campo
const aceptaPostulacionesEn = (hoy) => ({
  estado: Estado.ACTIVO,
  perfiles: {
    $elemMatch: {
      busquedaAbierta: true,
      $or: [{ busquedaHasta: null }, { busquedaHasta: { $gte: hoy } }],
    },
  },
});

// Con habilidadIds se quedan solo los que requieren al menos una de esas habilidades en algún perfil.
// Con colectivoId, solo los de ese colectivo; con colectivoIds, los de cualquiera de esos. Con aceptaPostulaciones, los que hoy reciben
// postulaciones (true) o los que no (false). Con q, los que tienen ese texto en el título o la
// descripción. Las condiciones van en un $and para que estado y la
// regla de la búsqueda no se pisen en la misma clave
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

// Para ordenar por título: el orden alfabético del español, sin distinguir mayúsculas ni acentos
// ("árbol" va con la A, no al final)
const COLLATION_ES = { locale: 'es', strength: 2 };

// El avance es el porcentaje del último logro (0 si no tiene), igual que Proyecto#porcentajeActual
const AVANCE = { $ifNull: [{ $arrayElemAt: ['$logros.porcentajeConcrecion', -1] }, 0] };

// Los órdenes que no salen de un campo guardado: se calculan en una agregación. Siempre desempata el
// _id (el más nuevo primero) para que las páginas no se mezclen
// - avance: el que más avanzó primero
// - cierre: la búsqueda de un proyecto cierra cuando cierra su primer perfil abierto. Primero los que
//   tienen una fecha de cierre por delante (la más próxima arriba), después los que buscan sin fecha
//   y al final los que ya no buscan (sin perfiles abiertos o con la fecha vencida)
const etapasDeOrden = (orden, hoy) =>
  orden === 'avance'
    ? [{ $addFields: { avance: AVANCE } }, { $sort: { avance: -1, _id: -1 } }]
    : [
        {
          $addFields: {
            abiertos: {
              $filter: {
                input: '$perfiles',
                as: 'perfil',
                cond: {
                  $and: [
                    { $ne: ['$$perfil.busquedaAbierta', false] },
                    {
                      $or: [
                        { $eq: [{ $ifNull: ['$$perfil.busquedaHasta', null] }, null] },
                        { $gte: ['$$perfil.busquedaHasta', hoy] },
                      ],
                    },
                  ],
                },
              },
            },
          },
        },
        {
          $addFields: {
            // La fecha más próxima entre los perfiles abiertos; null si ninguno tiene fecha
            proximoCierre: { $min: '$abiertos.busquedaHasta' },
          },
        },
        {
          $addFields: {
            rangoDeCierre: {
              $switch: {
                branches: [
                  { case: { $ne: [{ $ifNull: ['$proximoCierre', null] }, null] }, then: 0 },
                  { case: { $gt: [{ $size: '$abiertos' }, 0] }, then: 1 },
                ],
                default: 2,
              },
            },
          },
        },
        { $sort: { rangoDeCierre: 1, proximoCierre: 1, _id: -1 } },
      ];

// Una agregación no devuelve entidades con sus habilidades: se piden solo los ids ya ordenados y
// paginados, y después se traen los proyectos completos en ese mismo orden
const findOrdenadosPorCalculo = async (filtro, orden, hoy, { pagina, limite }) => {
  const etapas = [{ $match: filtro }, ...etapasDeOrden(orden, hoy)];
  if (limite) etapas.push({ $skip: (pagina - 1) * limite }, { $limit: limite });
  etapas.push({ $project: { _id: 0, id: 1 } });

  const ids = (await ProyectoModel.aggregate(etapas)).map((doc) => doc.id);
  const porId = new Map((await findByIds(ids)).map((proyecto) => [proyecto.id, proyecto]));
  return ids.map((id) => porId.get(id));
};

// Con limite devuelve solo esa página. Se ordena según `orden`: recientes y antiguos por _id (ver
// paginacion.js), titulo alfabéticamente, avance de mayor a menor y cierre por la búsqueda más
// próxima
export const findAll = async ({ pagina = 1, limite, orden, ...filtros } = {}) => {
  const hoy = filtros.hoy ?? new Date();
  const filtro = filtroDe({ ...filtros, hoy });
  if (orden === 'avance' || orden === 'cierre') {
    return findOrdenadosPorCalculo(filtro, orden, hoy, { pagina, limite });
  }

  const consulta =
    orden === 'titulo'
      ? ProyectoModel.find(filtro).sort({ titulo: 1, _id: -1 }).collation(COLLATION_ES)
      : ProyectoModel.find(filtro).sort({ _id: sentidoDe(orden) });

  const docs = await paginar(consulta, { pagina, limite }).populate(POBLAR);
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
