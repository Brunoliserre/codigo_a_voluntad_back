import app from './app.js';
import { conectar } from './config/mongo.js';
import * as geoSnapshot from './clients/geo.snapshot.js';

const port = process.env.PORT || 3000;

await conectar();

const estado = await geoSnapshot.cargar();
if (estado) {
  console.log(
    `Snapshot de Geo: ${estado.cantidad} localidades (tomado el ${estado.tomadoEn.toISOString()})`
  );
} else {
  console.warn('ATENCIÓN: no hay snapshot de Geo. Ejecutá npm run snapshot.');
}

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
