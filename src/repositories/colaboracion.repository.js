import { ColaboracionModel } from './schemas/colaboracion.schema.js';
import { aDocumento, aEntidad } from './mappers/colaboracion.mapper.js';
import { paginar, sentidoDe } from './paginacion.js';
import {
  EstadoColaboracion,
  ESTADOS_DE_PARTICIPACION,
} from '../domain/colaboracion/estado-colaboracion.js';

const CLAVE_DUPLICADA = 11000;
const esClaveDuplicada = (error) => error?.code === CLAVE_DUPLICADA;

const POBLAR = [
  {
    path: 'proyecto',
    populate: ['perfiles.habilidadesRequeridas', 'perfiles.habilidadesOpcionales'],
  },
  { path: 'colaboradora', populate: 'habilidades' },
];

export const findById = async (id) => {
  const doc = await ColaboracionModel.findOne({ id }).populate(POBLAR);
  return doc ? aEntidad(doc) : null;
};

// Con limite devuelve solo esa página; sin limite, todas (lo usan las consultas internas)
const findPaginado = async (filtro, { pagina = 1, limite, orden } = {}) => {
  const consulta = paginar(ColaboracionModel.find(filtro).sort({ _id: sentidoDe(orden) }), {
    pagina,
    limite,
  });
  const docs = await consulta.populate(POBLAR);
  return docs.map(aEntidad);
};

export const findByProyectoId = (proyectoId, paginacion) =>
  findPaginado({ proyectoId }, paginacion);

export const findByColaboradora = (colaboradoraId, paginacion) =>
  findPaginado({ colaboradoraId }, paginacion);

export const countByProyectoId = (proyectoId) => ColaboracionModel.countDocuments({ proyectoId });

export const countByColaboradora = (colaboradoraId) =>
  ColaboracionModel.countDocuments({ colaboradoraId });

export const findByProyectoYColaboradora = async (proyectoId, colaboradoraId) => {
  const docs = await ColaboracionModel.find({ proyectoId, colaboradoraId }).populate(POBLAR);
  return docs.map(aEntidad);
};

const findParticipaciones = async (filtro) => {
  const docs = await ColaboracionModel.find({
    ...filtro,
    estado: { $in: ESTADOS_DE_PARTICIPACION },
  })
    .sort({ fechaInicio: 1 })
    .populate(POBLAR);
  return docs.map(aEntidad);
};

// El listado público de participaciones: se pagina y se ordena como el resto de los listados
// (por _id según `orden`). Las consultas internas de arriba siguen devolviendo todo
const SOLO_PARTICIPACIONES = { estado: { $in: ESTADOS_DE_PARTICIPACION } };

export const findAllParticipaciones = (paginacion) =>
  findPaginado(SOLO_PARTICIPACIONES, paginacion);

export const countParticipaciones = () => ColaboracionModel.countDocuments(SOLO_PARTICIPACIONES);

export const findParticipacionesDeProyectos = (proyectoIds) =>
  findParticipaciones({ proyectoId: { $in: proyectoIds } });

export const findParticipacionesDeColaboradoras = (colaboradoraIds) =>
  findParticipaciones({ colaboradoraId: { $in: colaboradoraIds } });

// Cuántas postulaciones PENDIENTE tiene cada proyecto: Map proyectoId -> cantidad. Los proyectos sin
// pendientes no figuran en el Map
export const contarPendientesDeProyectos = async (proyectoIds) => {
  const cuentas = await ColaboracionModel.aggregate([
    { $match: { proyectoId: { $in: proyectoIds }, estado: EstadoColaboracion.PENDIENTE } },
    { $group: { _id: '$proyectoId', cantidad: { $sum: 1 } } },
  ]);
  return new Map(cuentas.map((c) => [c._id, c.cantidad]));
};

export const contarAceptadasPorPerfil = (proyectoId, perfilId) =>
  ColaboracionModel.countDocuments({ proyectoId, perfilId, estado: EstadoColaboracion.ACEPTADA });

// Cuántas participaciones hay en total (ACEPTADA o FINALIZADA): las postulaciones pendientes,
// rechazadas o canceladas no cuentan
export const contarParticipaciones = () =>
  ColaboracionModel.countDocuments({ estado: { $in: ESTADOS_DE_PARTICIPACION } });

export const existsByPerfil = async (proyectoId, perfilId) =>
  (await ColaboracionModel.exists({ proyectoId, perfilId })) !== null;

// Upsert por id de dominio: el id ya viene de la entidad, así que alta y modificación son la misma operación
export const save = async (colaboracion) => {
  await ColaboracionModel.updateOne({ id: colaboracion.id }, aDocumento(colaboracion), {
    upsert: true,
    runValidators: true,
  });
  return colaboracion;
};

// Alta de una postulación. Un índice único parcial impide dos postulaciones PENDIENTES de la misma
// persona para el mismo perfil, aunque lleguen a la vez: devuelve false si ya había una.
export const crearPostulacion = async (colaboracion) => {
  try {
    await ColaboracionModel.create(aDocumento(colaboracion));
    return true;
  } catch (error) {
    if (esClaveDuplicada(error)) return false;
    throw error;
  }
};

// Pasa de un estado a otro solo si en Mongo sigue estando en `estadoAnterior`: la condición viaja
// dentro del update, así que si otro cambio llegó antes no se lo pisa. Devuelve false en ese caso.
export const guardarTransicion = async (colaboracion, estadoAnterior) => {
  const { matchedCount } = await ColaboracionModel.updateOne(
    { id: colaboracion.id, estado: estadoAnterior },
    aDocumento(colaboracion)
  );
  return matchedCount === 1;
};

// Lo mismo para varias colaboraciones en un solo pedido. bulkWrite no es una transacción: si alguna
// ya había cambiado, las demás igual se guardan (cada una es una transición válida por sí sola).
// Devuelve false si alguna no pudo guardarse por ese motivo.
export const guardarTransiciones = async (cambios) => {
  if (cambios.length === 0) return true;
  const { matchedCount } = await ColaboracionModel.bulkWrite(
    cambios.map(({ colaboracion, estadoAnterior }) => ({
      updateOne: {
        filter: { id: colaboracion.id, estado: estadoAnterior },
        update: aDocumento(colaboracion),
      },
    }))
  );
  return matchedCount === cambios.length;
};

export const ResultadoAceptacion = Object.freeze({
  ACEPTADA: 'ACEPTADA',
  YA_NO_PENDIENTE: 'YA_NO_PENDIENTE',
  SIN_LUGAR: 'SIN_LUGAR',
});

// Números de lugar libres de un perfil con cupo. Las aceptadas anteriores a los lugares (sin número)
// se descuentan del total: ocupan un lugar aunque no tengan número.
const lugaresLibres = async (proyectoId, perfilId, cupo) => {
  if (cupo === null) return [null];
  const aceptadas = await ColaboracionModel.find(
    { proyectoId, perfilId, estado: EstadoColaboracion.ACEPTADA },
    'lugar'
  ).lean();
  const sinNumero = aceptadas.filter((doc) => doc.lugar == null).length;
  const ocupados = new Set(aceptadas.map((doc) => doc.lugar));
  const disponibles = Array.from({ length: Math.max(cupo - sinNumero, 0) }, (_, i) => i + 1);
  return disponibles.filter((lugar) => !ocupados.has(lugar));
};

// Acepta una postulación PENDIENTE respetando el cupo, sin carreras. Cada aceptada de un perfil con
// cupo reclama un número de lugar (1..cupo) y un índice único parcial impide que dos tengan el mismo:
// si dos aceptaciones simultáneas apuntan al último lugar, Mongo deja pasar a una sola y la otra
// recibe SIN_LUGAR. El update además exige que siga PENDIENTE, así que tampoco pisa un rechazo o una
// cancelación que haya llegado antes. La colaboración ya viene con el estado ACEPTADA en memoria.
// Límite conocido: si se baja el cupo de un perfil cuyas aceptadas tienen números altos, dos
// aceptaciones simultáneas podrían pasarse; el número de lugar no se reasigna.
export const aceptarPendiente = async (colaboracion, cupo) => {
  const libres = await lugaresLibres(colaboracion.proyecto.id, colaboracion.perfil.id, cupo);
  for (const lugar of libres) {
    try {
      const { matchedCount } = await ColaboracionModel.updateOne(
        { id: colaboracion.id, estado: EstadoColaboracion.PENDIENTE },
        { ...aDocumento(colaboracion), lugar }
      );
      return matchedCount === 1
        ? ResultadoAceptacion.ACEPTADA
        : ResultadoAceptacion.YA_NO_PENDIENTE;
    } catch (error) {
      if (!esClaveDuplicada(error)) throw error;
    }
  }
  return ResultadoAceptacion.SIN_LUGAR;
};

// Deshace el alta de una postulación que no debió quedar (ver colaboracion.service#postular)
export const deleteById = async (id) => {
  await ColaboracionModel.deleteOne({ id });
};

export const _reset = async () => ColaboracionModel.deleteMany({});
