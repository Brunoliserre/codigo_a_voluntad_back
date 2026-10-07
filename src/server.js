import app from './app.js';
import { seedInicial } from './seed/index.seed.js';
import { conectar } from './config/mongo.js';

const port = process.env.PORT || 3000;

await conectar();

if (process.env.NODE_ENV !== 'test') {
  seedInicial();
}

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
