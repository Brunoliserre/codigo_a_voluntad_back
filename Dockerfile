# Imagen base: Node LTS sobre Alpine Linux (liviana)
FROM node:22-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

# La imagen es la de producción (Render y DigitalOcean): con NODE_ENV=production la cookie de sesión se
# marca secure y solo viaja por HTTPS. El docker-compose.yml de desarrollo lo pisa con development
ENV NODE_ENV=production

# Copiamos primero los archivos de dependencias para aprovechar el cache de Docker:
# si package.json no cambia, Docker reutiliza esta capa y no reinstala todo de nuevo.
COPY package*.json ./

# Instalamos solo las dependencias de producción (sin devDependencies)
RUN npm ci --omit=dev

# Ahora copiamos el resto del código fuente
COPY src ./src

# Puerto en el que escucha la app (documentativo, no publica el puerto por sí solo)
EXPOSE 3000

# Comando por defecto al levantar el contenedor
CMD ["node", "src/server.js"]
