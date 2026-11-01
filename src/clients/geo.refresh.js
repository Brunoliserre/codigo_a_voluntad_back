import cron from 'node-cron';
import * as geoClient from './geo.client.js';
import * as geoSnapshot from './geo.snapshot.js';

// Política de refresh del snapshot: se carga al arrancar y se renueva con un cron.
// Por defecto, todos los días a las 3 de la mañana.
const CRON_POR_DEFECTO = '0 3 * * *';

const describir = ({ cantidad, tomadoEn }) =>
  `${cantidad} localidades (tomado el ${tomadoEn.toISOString()})`;

// Si Geo falla se conserva el snapshot que ya había: un refresh fallido no lo pisa
export const refrescar = async () => {
  const localidades = await geoClient.obtenerImagenDeUbicaciones();
  await geoSnapshot.guardar(localidades);
  return geoSnapshot.estado();
};

const refrescarSinFallar = async () => {
  try {
    console.log(`Snapshot de Geo renovado: ${describir(await refrescar())}`);
  } catch (error) {
    console.error(
      `No se pudo renovar el snapshot de Geo, se conserva el anterior: ${error.message}`
    );
  }
};

// Sin snapshot ni respaldo no se espera al cron de la madrugada: se reintenta seguido hasta lograrlo
// (Geo puede tardar en despertar). El timer no mantiene vivo el proceso.
const reintentarHastaTenerSnapshot = () => {
  const intervalo = Number(process.env.GEO_REINTENTO_MS ?? 60000);
  const intentar = async () => {
    if (geoSnapshot.estado()) return;
    await refrescarSinFallar();
    if (!geoSnapshot.estado()) setTimeout(intentar, intervalo).unref();
  };
  setTimeout(intentar, intervalo).unref();
};

// Nunca falla por culpa de Geo: si no responde se usa el respaldo, y si tampoco hay respaldo el
// servidor arranca igual y reintenta. Devuelve la tarea para poder detenerla.
export const iniciar = async () => {
  const expresion = process.env.GEO_REFRESH_CRON ?? CRON_POR_DEFECTO;
  if (!cron.validate(expresion)) {
    throw new Error(`GEO_REFRESH_CRON no es una expresión cron válida: ${expresion}`);
  }

  try {
    console.log(`Snapshot de Geo: ${describir(await refrescar())}`);
  } catch (error) {
    console.warn(`No se pudo traer el snapshot de Geo: ${error.message}`);
    const respaldo = await geoSnapshot.cargarRespaldo();
    if (respaldo) {
      console.warn(`Se usa el respaldo local: ${describir(respaldo)}`);
    } else {
      console.warn('ATENCIÓN: no hay snapshot de Geo, se va a reintentar hasta conseguirlo.');
      reintentarHastaTenerSnapshot();
    }
  }

  return cron.schedule(expresion, refrescarSinFallar);
};
