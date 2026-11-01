import app from './app.js';
import { conectar } from './config/mongo.js';
import { iniciar as iniciarSnapshotDeGeo } from './clients/geo.refresh.js';

const port = process.env.PORT || 3000;

await conectar();
await iniciarSnapshotDeGeo();

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
