import app from './app.js';
import { conectar } from './config/mongo.js';
import { iniciar as iniciarSnapshotDeGeo } from './clients/geo.refresh.js';
import { iniciar as iniciarReparacionDeCierres } from './jobs/reparar-cierres.js';
import { jwtSecret } from './config/auth.js';

const port = process.env.PORT || 3000;

jwtSecret();

await conectar();
await iniciarSnapshotDeGeo();
iniciarReparacionDeCierres();

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
