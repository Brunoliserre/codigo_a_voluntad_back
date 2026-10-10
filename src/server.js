import app from './app.js';
import { conectar } from './config/mongo.js';

const port = process.env.PORT || 3000;

await conectar();

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
