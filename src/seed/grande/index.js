import * as habilidadService from '../../services/habilidad.service.js';
import * as colectivoService from '../../services/colectivo.service.js';
import * as colaboradoraService from '../../services/colaboradora.service.js';
import * as proyectoService from '../../services/proyecto.service.js';
import * as colaboracionService from '../../services/colaboracion.service.js';
import * as mensajeService from '../../services/mensaje-interno.service.js';
import * as authService from '../../services/auth.service.js';
import { crearHabilidadSchema } from '../../schemas/habilidad.schema.js';
import { registroSchema } from '../../schemas/auth.schema.js';
import { crearProyectoSchema } from '../../schemas/proyecto.schema.js';
import { actualizarPerfilSchema } from '../../schemas/perfil.schema.js';
import { crearLogroSchema } from '../../schemas/logro.schema.js';
import {
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../../schemas/colaboracion.schema.js';
import { enviarMensajeSchema } from '../../schemas/mensaje-interno.schema.js';
import { TipoColectivo } from '../../domain/colectivo/tipo-colectivo.js';
import { Estado } from '../../domain/proyecto/estado.js';
import { EstadoColaboracion } from '../../domain/colaboracion/estado-colaboracion.js';
import { Modalidad } from '../../domain/perfil/modalidad.js';
import { UnidadCompromiso } from '../../domain/compromiso/unidad-compromiso.js';
import { TipoPronombre } from '../../domain/colaboradora/tipo-pronombre.js';
import { Rol } from '../../domain/usuario/rol.js';
import { PASSWORD_DEMO } from '../usuario.seed.js';
import { seedInicial } from '../index.seed.js';
import { HabilidadModel } from '../../repositories/schemas/habilidad.schema.js';
import { ColectivoModel } from '../../repositories/schemas/colectivo.schema.js';
import { ColaboradoraModel } from '../../repositories/schemas/colaboradora.schema.js';
import { ProyectoModel } from '../../repositories/schemas/proyecto.schema.js';
import { ColaboracionModel } from '../../repositories/schemas/colaboracion.schema.js';
import { MensajeInternoModel } from '../../repositories/schemas/mensaje-interno.schema.js';
import { UsuarioModel } from '../../repositories/schemas/usuario.schema.js';
import { crearAzar } from './azar.js';
import * as datos from './datos.js';

// Seed grande: el seed inicial (las cuentas de demo y los datos que usa Postman, sin cambios) más un
// volumen de datos para paginar en Explorar y en /admin y para que el mapa por provincia se luzca.
//
// Todo pasa por los mismos schemas de Zod y los mismos services que usan los endpoints: cada alta se
// valida con el schema del body (como el controller) y después llama al service, así que los datos
// cumplen las mismas reglas que la API (cupos, habilidades requeridas, transiciones de estado,
// localidades del snapshot de Geo). La única excepción son los estados PAUSADO y CANCELADO: existen
// en el dominio y en los filtros de búsqueda, pero la API todavía no tiene cómo pasar un proyecto a
// esos estados, así que el seed los asigna directo sobre el proyecto (ver pausarOCancelar).
//
// Es determinista: con la misma semilla (SEED_SEMILLA, por defecto 2026) carga los mismos nombres,
// provincias, estados y cantidades. Lo que cambia entre corridas son los ids (UUID), las fechas de
// alta y las fechas relativas a hoy (cierre de búsquedas y logros).

export const SEMILLA_POR_DEFECTO = 2026;

export const VOLUMEN = Object.freeze({
  // Colectivos con localidad: primero uno por provincia y el resto en las más pobladas
  colectivosConLocalidad: 34,
  // De alcance nacional (sin localidad): salen en el mapa de todas las provincias
  colectivosNacionales: 6,
  colaboradoras: 145,
  proyectosPorColectivo: [2, 4],
  postulacionesPorPerfil: [0, 4],
  mensajes: 200,
});

// Provincias que reciben los colectivos que sobran después de dar uno a cada provincia (ids de Geo:
// Buenos Aires, CABA, Córdoba, Santa Fe, Mendoza y Tucumán)
const PROVINCIAS_GRANDES = ['06', '02', '14', '82', '50', '90'];

const PESOS_ESTADO_PROYECTO = {
  [Estado.ACTIVO]: 65,
  [Estado.FINALIZADO]: 15,
  [Estado.PAUSADO]: 12,
  [Estado.CANCELADO]: 8,
};

const PESOS_POSTULACION = {
  [EstadoColaboracion.PENDIENTE]: 35,
  [EstadoColaboracion.ACEPTADA]: 30,
  [EstadoColaboracion.RECHAZADA]: 12,
  [EstadoColaboracion.CANCELADA]: 10,
  [EstadoColaboracion.FINALIZADA]: 13,
};

const DIA = 24 * 60 * 60 * 1000;

// Las fechas relativas parten del comienzo del día (UTC): dos corridas del mismo día dan lo mismo
const hoy = () => {
  const ahora = new Date();
  return Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate());
};
const enDias = (dias) => new Date(hoy() + dias * DIA).toISOString();

const dosDigitos = (n) => String(n).padStart(2, '0');
const tresDigitos = (n) => String(n).padStart(3, '0');

export const emailDeColectivo = (n) => `colectivo${dosDigitos(n)}@example.org`;
export const emailDeColaboradora = (n) => `colaboradora${tresDigitos(n)}@example.org`;

// El alta de cada colectivo y colaboradora nuevos es la del registro (POST /auth/registro): el
// mismo schema, con email y contraseña, y el mismo service, que crea el perfil y su cuenta juntos
const registrar = (tipo, email, perfil) =>
  authService.registrar(
    registroSchema.parse({
      tipo,
      email,
      password: PASSWORD_DEMO,
      [tipo === Rol.COLECTIVO ? 'colectivo' : 'colaboradora']: perfil,
    })
  );

// --- Habilidades ---

const seedHabilidades = async () => {
  for (const [titulo, descripcion] of datos.HABILIDADES) {
    await habilidadService.crearHabilidad(crearHabilidadSchema.parse({ titulo, descripcion }));
  }
  // El catálogo completo, con las del seed inicial, indexado por título
  return new Map((await habilidadService.listarHabilidades()).map((h) => [h.titulo, h]));
};

// --- Colectivos ---

// Una localidad por colectivo: todas las provincias del snapshot tienen al menos uno y los que
// sobran van a las provincias grandes. Se ordena por id para no depender del orden de Geo
const elegirLocalidades = (azar, localidades, cantidad) => {
  const porProvincia = new Map();
  for (const localidad of [...localidades].sort((a, b) => String(a.id).localeCompare(b.id))) {
    const provinciaId = String(localidad.provincia.id);
    if (!porProvincia.has(provinciaId)) porProvincia.set(provinciaId, []);
    porProvincia.get(provinciaId).push(localidad);
  }
  const provincias = [...porProvincia.keys()].sort();
  const grandes = PROVINCIAS_GRANDES.filter((id) => porProvincia.has(id));
  const extras = grandes.length > 0 ? grandes : provincias;

  const elegidas = [];
  for (let i = 0; i < cantidad; i += 1) {
    const provinciaId = i < provincias.length ? provincias[i] : extras[i % extras.length];
    elegidas.push(azar.elegir(porProvincia.get(provinciaId)));
  }
  return elegidas;
};

const seedColectivos = async (azar, localidades, volumen) => {
  const usados = new Set();
  const pedidos = [];

  for (const localidad of elegirLocalidades(azar, localidades, volumen.colectivosConLocalidad)) {
    const tipoColectivo = azar.elegir(Object.values(TipoColectivo));
    const base = datos.nombreDeColectivo(azar, tipoColectivo, localidad.nombre, usados);
    let nombre = base;
    for (let n = 2; usados.has(nombre); n += 1) nombre = `${base} ${n}`;
    usados.add(nombre);
    pedidos.push({
      nombre,
      descripcion: azar.elegir(datos.DESCRIPCIONES_COLECTIVO),
      tipoColectivo,
      localidadId: String(localidad.id),
    });
  }

  for (const [nombre, tipoColectivo, descripcion] of datos.COLECTIVOS_NACIONALES.slice(
    0,
    volumen.colectivosNacionales
  )) {
    pedidos.push({ nombre, descripcion, tipoColectivo });
  }

  // Cada colectivo con una cuenta: colectivo01@example.org, colectivo02@example.org, ...
  const colectivos = [];
  for (const [i, pedido] of pedidos.entries()) {
    const cuenta = await registrar(Rol.COLECTIVO, emailDeColectivo(i + 1), pedido);
    const colectivo = await colectivoService.obtenerColectivo(cuenta.colectivoId);
    colectivos.push({ colectivo, cuenta });
  }
  return colectivos;
};

// --- Colaboradoras ---

const telefono = (azar) => `+54911${String(azar.entero(10000000, 99999999))}`;

const pronombresAlAzar = (azar) => {
  if (!azar.probabilidad(0.7)) return [];
  const pronombre = azar.ponderado({
    [TipoPronombre.ELLA]: 45,
    [TipoPronombre.EL]: 45,
    [TipoPronombre.ELLE]: 7,
    [TipoPronombre.OTRO]: 3,
  });
  return pronombre === TipoPronombre.OTRO
    ? [{ pronombre, otroPronombre: 'Cualquiera' }]
    : [{ pronombre }];
};

const datosDeColaboradora = (azar, n, habilidades) => {
  const email = emailDeColaboradora(n);
  const pedido = {
    presentacion: azar.elegir(datos.PRESENTACIONES),
    pronombres: pronombresAlAzar(azar),
    habilidadIds: azar.algunos(habilidades, azar.entero(1, 4)).map((h) => h.id),
    mediosDeContacto: [{ tipo: 'EMAIL', valor: email }],
  };

  let base;
  if (azar.probabilidad(0.25)) {
    pedido.nickname = `${azar.elegir(datos.NICKNAMES)}${n}`;
    base = pedido.nickname;
  } else {
    pedido.nombre = azar.elegir(datos.NOMBRES);
    pedido.apellido = azar.elegir(datos.APELLIDOS);
    base = `${pedido.nombre} ${pedido.apellido}`;
  }
  if (azar.probabilidad(0.4)) pedido.cuentaGithub = `${datos.slug(base)}-${n}`;

  if (azar.probabilidad(0.5))
    pedido.mediosDeContacto.push({ tipo: 'WHATSAPP', valor: telefono(azar) });
  if (azar.probabilidad(0.15)) pedido.mediosDeContacto.push({ tipo: 'SMS', valor: telefono(azar) });

  pedido.aceptaMensajesInternos = azar.probabilidad(0.75);
  pedido.aceptaNotificacionesExternas = pedido.aceptaMensajesInternos && azar.probabilidad(0.5);
  if (pedido.aceptaNotificacionesExternas) {
    pedido.medioPreferido = azar.elegir(pedido.mediosDeContacto).tipo;
  }
  return pedido;
};

// Cada una con su cuenta: colaboradora001@example.org, colaboradora002@example.org, ...
const seedColaboradoras = async (azar, habilidadesPorTitulo, volumen) => {
  const habilidades = [...habilidadesPorTitulo.values()].sort((a, b) =>
    a.titulo.localeCompare(b.titulo, 'es')
  );
  const colaboradoras = [];
  for (let n = 1; n <= volumen.colaboradoras; n += 1) {
    const pedido = datosDeColaboradora(azar, n, habilidades);
    const cuenta = await registrar(Rol.COLABORADORA, emailDeColaboradora(n), pedido);
    colaboradoras.push(await colaboradoraService.obtenerColaboradora(cuenta.colaboradoraId));
  }
  return colaboradoras;
};

// --- Proyectos ---

const CANTIDAD_POR_UNIDAD = {
  [UnidadCompromiso.HORAS_SEMANALES]: [2, 10],
  [UnidadCompromiso.HORAS_MENSUALES]: [4, 30],
  [UnidadCompromiso.HORAS_TOTALES]: [10, 80],
};

const datosDePerfil = (azar, [descripcion, titulosRequeridos], habilidadesPorTitulo) => {
  const requeridas = azar
    .algunos(titulosRequeridos, azar.entero(1, Math.min(2, titulosRequeridos.length)))
    .map((titulo) => habilidadesPorTitulo.get(titulo));
  const resto = [...habilidadesPorTitulo.values()]
    .filter((h) => !requeridas.includes(h))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  const unidad = azar.elegir(Object.values(UnidadCompromiso));

  const perfil = {
    descripcion,
    compromiso: { unidad, cantidad: azar.entero(...CANTIDAD_POR_UNIDAD[unidad]) },
    modalidades: azar.algunos(Object.values(Modalidad), azar.entero(1, 2)),
    habilidadesRequeridasIds: requeridas.map((h) => h.id),
    habilidadesOpcionalesIds: azar.algunos(resto, azar.entero(0, 2)).map((h) => h.id),
  };
  if (azar.probabilidad(0.4)) perfil.cupo = azar.entero(2, 5);
  if (azar.probabilidad(0.3)) perfil.busquedaHasta = enDias(azar.entero(15, 120));
  return perfil;
};

const datosDeProyecto = (azar, [titulo, descripcion], habilidadesPorTitulo) => {
  const pedido = {
    titulo,
    descripcion,
    perfiles: azar
      .algunos(datos.PERFILES, azar.entero(1, 3))
      .map((perfil) => datosDePerfil(azar, perfil, habilidadesPorTitulo)),
  };
  if (azar.probabilidad(0.3)) {
    const nombre = datos.slug(titulo);
    pedido.enlaceSistema = `https://${nombre}.example.org`;
    pedido.enlaceCodigoFuente = `https://github.com/example/${nombre}`;
  }
  return pedido;
};

// Los estados al azar según su peso, asegurando que cada uno aparezca al menos una vez
const estadosDeProyectos = (azar, cantidad) => {
  const estados = Array.from({ length: cantidad }, () => azar.ponderado(PESOS_ESTADO_PROYECTO));
  const todos = Object.values(Estado);
  // Cada faltante reemplaza a un estado que se repite, para no borrar uno que aparecía una sola vez
  for (const faltante of todos.filter((estado) => !estados.includes(estado))) {
    const repetidas = [...estados.keys()].filter(
      (i) => estados.filter((estado) => estado === estados[i]).length > 1
    );
    if (repetidas.length === 0) break;
    estados[azar.elegir(repetidas)] = faltante;
  }
  return estados;
};

// Logros con avance creciente y fechas pasadas en orden. Un proyecto finalizado llega al 100%
const seedLogros = async (azar, proyecto, estado) => {
  const cantidad = estado === Estado.FINALIZADO ? azar.entero(1, 3) : azar.entero(0, 3);
  const descripciones = azar.algunos(datos.LOGROS, cantidad);
  let porcentaje = 0;
  let diasAtras = azar.entero(150, 300);
  for (const [i, descripcion] of descripciones.entries()) {
    const ultimo = i === descripciones.length - 1;
    porcentaje =
      ultimo && estado === Estado.FINALIZADO ? 100 : Math.min(95, porcentaje + azar.entero(10, 35));
    diasAtras = Math.max(1, diasAtras - azar.entero(20, 60));
    await proyectoService.agregarLogro(
      proyecto.id,
      crearLogroSchema.parse({
        descripcion,
        porcentajeConcrecion: porcentaje,
        fecha: enDias(-diasAtras),
      })
    );
  }
};

const seedProyectos = async (azar, colectivos, habilidadesPorTitulo, volumen) => {
  const pedidos = [];
  for (const { colectivo, cuenta } of colectivos) {
    const cantidad = azar.entero(...volumen.proyectosPorColectivo);
    for (const proyecto of azar.algunos(datos.PROYECTOS, cantidad)) {
      pedidos.push({ colectivo, cuenta, datos: proyecto });
    }
  }

  const estados = estadosDeProyectos(azar, pedidos.length);
  const proyectos = [];
  for (const [i, pedido] of pedidos.entries()) {
    const datosProyecto = crearProyectoSchema.parse(
      datosDeProyecto(azar, pedido.datos, habilidadesPorTitulo)
    );
    // Como el controller: el dueño es el colectivo de la sesión
    const proyecto = await proyectoService.crearProyecto({
      ...datosProyecto,
      colectivoId: pedido.colectivo.id,
    });
    await seedLogros(azar, proyecto, estados[i]);
    proyectos.push({ proyecto, cuenta: pedido.cuenta, estado: estados[i] });
  }
  return proyectos;
};

// --- Postulaciones ---

const postular = async (proyecto, perfil, colaboradora, anonima) => {
  const { perfilId, anonima: esAnonima } = postularseSchema.parse({ perfilId: perfil.id, anonima });
  return colaboracionService.postular({
    proyectoId: proyecto.id,
    perfilId,
    colaboradoraId: colaboradora.id,
    anonima: esAnonima,
  });
};

const resolverComoColectivo = (proyecto, postulacion, cambio) =>
  colaboracionService.resolverPostulacion({
    proyectoId: proyecto.id,
    id: postulacion.id,
    ...resolverPostulacionSchema.parse(cambio),
  });

const resolverComoColaboradora = (colaboradora, postulacion, cambio) =>
  colaboracionService.resolverPostulacionPropia({
    colaboradoraId: colaboradora.id,
    id: postulacion.id,
    ...resolverPostulacionPropiaSchema.parse(cambio),
  });

// Un proyecto cancelado nunca llegó a armar equipo: solo quedan postulaciones rechazadas o retiradas
const PESOS_POSTULACION_CANCELADO = {
  [EstadoColaboracion.RECHAZADA]: 1,
  [EstadoColaboracion.CANCELADA]: 1,
};

const seedPostulacionesDeProyecto = async (azar, { proyecto, estado }, colaboradoras, volumen) => {
  // Una sola postulación por persona y proyecto: un rechazo o una baja la bloquean en todo el
  // proyecto, y así ninguna choca con esa regla
  const yaPostuladas = new Set();
  const pesos = estado === Estado.CANCELADO ? PESOS_POSTULACION_CANCELADO : PESOS_POSTULACION;

  for (const perfil of proyecto.perfiles) {
    const candidatas = colaboradoras.filter(
      (c) => !yaPostuladas.has(c.id) && perfil.esCubiertoPor(c)
    );
    const cantidad = Math.min(candidatas.length, azar.entero(...volumen.postulacionesPorPerfil));
    // Las que ocupan un lugar del cupo ahora: una FINALIZADA lo ocupó y lo liberó al irse
    let aceptadas = 0;

    for (const colaboradora of azar.algunos(candidatas, cantidad)) {
      yaPostuladas.add(colaboradora.id);
      let destino = azar.ponderado(pesos);
      const ocupaCupo =
        destino === EstadoColaboracion.ACEPTADA || destino === EstadoColaboracion.FINALIZADA;
      // Con el cupo lleno el colectivo ya no puede aceptar: queda esperando respuesta. Una que va a
      // quedar FINALIZADA también necesita un lugar libre para que primero la acepten
      if (ocupaCupo && perfil.cupo !== null && aceptadas >= perfil.cupo) {
        destino = EstadoColaboracion.PENDIENTE;
      }

      const postulacion = await postular(proyecto, perfil, colaboradora, azar.probabilidad(0.1));
      switch (destino) {
        case EstadoColaboracion.ACEPTADA:
          await resolverComoColectivo(proyecto, postulacion, { estado: destino });
          aceptadas += 1;
          break;
        case EstadoColaboracion.RECHAZADA:
          await resolverComoColectivo(proyecto, postulacion, { estado: destino });
          break;
        case EstadoColaboracion.CANCELADA:
          await resolverComoColaboradora(colaboradora, postulacion, { estado: destino });
          break;
        case EstadoColaboracion.FINALIZADA: {
          // Participó y se fue: la baja la da a veces la persona y a veces el colectivo
          await resolverComoColectivo(proyecto, postulacion, {
            estado: EstadoColaboracion.ACEPTADA,
          });
          const baja = { estado: destino, motivo: azar.elegir(datos.MOTIVOS_DE_BAJA) };
          if (azar.probabilidad(0.7))
            await resolverComoColaboradora(colaboradora, postulacion, baja);
          else await resolverComoColectivo(proyecto, postulacion, baja);
          break;
        }
        default:
          break;
      }
    }
  }
};

// --- Estados de los proyectos ---

// Algunos perfiles de proyectos activos cierran la búsqueda después de recibir postulaciones, como
// hace el seed inicial con los analistas de datos
const cerrarAlgunasBusquedas = async (azar, { proyecto }) => {
  for (const perfil of proyecto.perfiles) {
    if (azar.probabilidad(0.12)) {
      await proyectoService.actualizarPerfil(
        proyecto.id,
        perfil.id,
        actualizarPerfilSchema.parse({ busquedaAbierta: false })
      );
    }
  }
};

// La API no tiene (todavía) cómo pausar o cancelar un proyecto: el PATCH solo acepta FINALIZADO. El
// dominio y el filtro ?estado= sí conocen PAUSADO y CANCELADO, así que el seed los asigna directo y
// guarda con el mismo control de versión que el resto. Un proyecto pausado o cancelado no recibe
// postulaciones (Proyecto#perfilAceptaPostulaciones)
const pausarOCancelar = async (proyectoId, estado) => {
  const proyecto = await proyectoService.obtenerProyecto(proyectoId);
  proyecto.estado = estado;
  await proyectoService.guardar(proyecto);
};

const aplicarEstado = async (azar, entrada) => {
  switch (entrada.estado) {
    case Estado.ACTIVO:
      return cerrarAlgunasBusquedas(azar, entrada);
    // Finalizar cierra las colaboraciones: las aceptadas quedan FINALIZADAS y las pendientes CANCELADAS
    case Estado.FINALIZADO:
      return proyectoService.finalizarProyecto(entrada.proyecto.id);
    default:
      return pausarOCancelar(entrada.proyecto.id, entrada.estado);
  }
};

// --- Mensajes ---

// Mensajes de la cuenta del colectivo dueño a colaboradoras que aceptan mensajes internos, desde
// proyectos que no están finalizados. Algunos quedan leídos para probar el filtro ?leido
const seedMensajes = async (azar, proyectos, colaboradoras, volumen) => {
  const remitentes = proyectos.filter((p) => p.estado !== Estado.FINALIZADO);
  const destinatarias = colaboradoras.filter((c) => c.puedeRecibirMensajes());
  if (remitentes.length === 0 || destinatarias.length === 0) return;

  for (let i = 0; i < volumen.mensajes; i += 1) {
    const { proyecto, cuenta } = azar.elegir(remitentes);
    const colaboradora = azar.elegir(destinatarias);
    const pedido = { proyectoId: proyecto.id, contenido: azar.elegir(datos.MENSAJES) };
    if (azar.probabilidad(0.5)) pedido.perfilId = azar.elegir(proyecto.perfiles).id;

    const mensaje = await mensajeService.enviarMensaje(
      colaboradora.id,
      enviarMensajeSchema.parse(pedido),
      cuenta
    );
    if (azar.probabilidad(0.4))
      await mensajeService.actualizarLeido(colaboradora.id, mensaje.id, true);
  }
};

// --- Todo junto ---

// localidades: las del snapshot de Geo (geoSnapshot.listarLocalidades()), de donde salen las
// provincias y localidades de los colectivos. volumen permite cargar menos datos (lo usan los tests)
export const seedGrande = async ({
  localidades,
  semilla = SEMILLA_POR_DEFECTO,
  volumen = VOLUMEN,
} = {}) => {
  if (!localidades?.length) {
    throw new Error('El seed grande necesita las localidades del snapshot de Geo');
  }
  const azar = crearAzar(semilla);

  await seedInicial();

  const habilidadesPorTitulo = await seedHabilidades();
  const colectivos = await seedColectivos(azar, localidades, volumen);
  const colaboradoras = await seedColaboradoras(azar, habilidadesPorTitulo, volumen);
  const proyectos = await seedProyectos(azar, colectivos, habilidadesPorTitulo, volumen);

  for (const entrada of proyectos) {
    await seedPostulacionesDeProyecto(azar, entrada, colaboradoras, volumen);
  }

  // Los mensajes van antes de finalizar: un proyecto finalizado ya no puede enviar
  await seedMensajes(azar, proyectos, colaboradoras, volumen);

  for (const entrada of proyectos) await aplicarEstado(azar, entrada);

  return resumir();
};

// Lo que quedó en la base (con el seed inicial incluido), contado después de los cierres: al
// finalizar un proyecto sus pendientes pasan a CANCELADAS y sus aceptadas a FINALIZADAS
const contarPorEstado = async (modelo) => {
  const grupos = await modelo.aggregate([{ $group: { _id: '$estado', cantidad: { $sum: 1 } } }]);
  return Object.fromEntries(grupos.map(({ _id, cantidad }) => [_id, cantidad]).sort());
};

export const resumir = async () => ({
  habilidades: await HabilidadModel.countDocuments(),
  colectivos: await ColectivoModel.countDocuments(),
  colectivosNacionales: await ColectivoModel.countDocuments({ ubicacion: null }),
  colaboradoras: await ColaboradoraModel.countDocuments(),
  usuarios: await UsuarioModel.countDocuments(),
  proyectos: await contarPorEstado(ProyectoModel),
  postulaciones: await contarPorEstado(ColaboracionModel),
  mensajes: await MensajeInternoModel.countDocuments(),
});
