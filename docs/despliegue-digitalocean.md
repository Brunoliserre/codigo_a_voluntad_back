# Despliegue en DigitalOcean

Un único servidor (Droplet) con Docker, como propone el enunciado: una imagen para la API, otra para
MongoDB y NGINX adelante como proxy reverso. Todo se levanta con `docker-compose.prod.yml`.

```
                         ┌─▶ /api/...  ──▶ API (Express) ──▶ MongoDB
Internet ──▶ NGINX (HTTPS)
                         └─▶ el resto  ──▶ bundle del front (carpeta public/)
```

NGINX hace dos cosas:

- **HTTPS**: la cookie de sesión es `secure`, así que el navegador solo la guarda si el sitio va por
  HTTPS. NGINX maneja el certificado (Let's Encrypt, gratis).
- **Sirve el front**: los archivos del bundle (`dist` de `vite build`) los entrega NGINX directo, y
  solo lo que empieza con `/api` llega a Express. La API y Mongo no tienen puertos hacia afuera.

## 1. Crear el servidor

1. Crear una cuenta en DigitalOcean. Con el GitHub Student Developer Pack hay crédito gratis.
2. **Create → Droplets**:
   - **Imagen**: Marketplace → **Docker on Ubuntu** (ya trae Docker y Docker Compose).
   - **Plan**: Basic, 2 GB de RAM. Con 1 GB anda, pero el build de la imagen y Mongo juntos quedan
     justos (ver "Si el servidor tiene 1 GB" al final).
   - **Región**: la más cercana disponible (DigitalOcean no tiene región en Sudamérica; New York va bien).
   - **Autenticación**: clave SSH.
3. Anotar la **IP pública** del Droplet.

## 2. Elegir el dominio

Let's Encrypt no da certificados para una IP sola: hace falta un nombre.

- **Sin dominio propio**: usar `sslip.io`, que apunta a la IP sin configurar nada. Si la IP es
  `164.92.10.20`, el dominio es **`164-92-10-20.sslip.io`**.
- **Con dominio propio**: crear un registro **A** que apunte a la IP del Droplet.

## 3. Preparar el servidor

```bash
ssh root@IP_DEL_DROPLET

# Firewall: solo SSH, HTTP y HTTPS
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
ufw status    # si aparecen otros puertos abiertos (ej. 2375/2376 de Docker), borrarlos con ufw delete

# Código (si el repo es privado, GitHub pide un token personal como contraseña)
git clone https://github.com/ddsw-man/ddsw-martes-2c2026-backend-group-7.git app
cd app
git checkout dev
```

## 4. Variables de producción

Crear `.env` en la carpeta del proyecto (nunca se sube al repo):

```bash
cat > .env <<FIN
DOMINIO=164-92-10-20.sslip.io
JWT_SECRET=$(openssl rand -hex 48)
FIN
```

El `JWT_SECRET` tiene que ser distinto del de desarrollo. `NODE_ENV=production` y la conexión a
Mongo ya están en `docker-compose.prod.yml`.

## 5. Primer certificado

NGINX no arranca sin certificado, así que el primero se pide antes de levantarlo, con certbot
atendiendo él mismo el puerto 80:

```bash
mkdir -p certbot/conf certbot/www data public
source .env
docker compose -f docker-compose.prod.yml run --rm -p 80:80 --entrypoint certbot certbot \
  certonly --standalone -d "$DOMINIO" -m TU_EMAIL --agree-tos --no-eff-email
```

Tiene que terminar con `Successfully received certificate`. Las renovaciones después son
automáticas: el servicio `certbot` prueba cada 12 horas y NGINX recarga el certificado cada 6.

## 6. Levantar todo

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps    # en ~1 minuto, app y mongo tienen que figurar healthy
```

Probar en el navegador:

- `https://DOMINIO/api/healthcheck` → `{"status":"ok", ...}`
- `https://DOMINIO/api/docs` → Swagger
- `http://DOMINIO` → redirige a `https://`
- `https://DOMINIO` → el front. Mientras no se haya subido el bundle responde `404` (es lo esperado).

## 7. Subir el front

El front se compila en la máquina de quien lo despliega y se copia el resultado (`dist/`) a la
carpeta `public/` del servidor. NGINX lo sirve directo, sin reiniciar nada:

```bash
# En la carpeta del front, en tu computadora
npm run build
scp -r dist/* root@IP_DEL_DROPLET:~/app/public/
```

Para una versión nueva del front se repite lo mismo. El `index.html` no se cachea, así que los
usuarios reciben la versión nueva al recargar.

## 8. Datos iniciales

```bash
docker compose -f docker-compose.prod.yml exec app npm run seed
```

**Nunca `seed:reset` ni `seed:grande` en producción**: borran la base (con `NODE_ENV=production` se
niegan a correr salvo con `SEED_PERMITIR_PRODUCCION=1`). Ojo: la seed crea las cuentas de demo del
README, con contraseña conocida. Para una demo sirve; para datos reales no.

## Operación del día a día

```bash
# Desplegar una versión nueva
git pull
docker compose -f docker-compose.prod.yml up -d --build

# Ver logs
docker compose -f docker-compose.prod.yml logs -f app
docker compose -f docker-compose.prod.yml logs nginx

# Backup de la base (queda en el servidor; conviene bajarlo con scp)
docker compose -f docker-compose.prod.yml exec -T mongo mongodump --archive --db codigo-a-voluntad > backup-$(date +%F).archive

# Restaurar un backup
docker compose -f docker-compose.prod.yml exec -T mongo mongorestore --archive < backup-AAAA-MM-DD.archive
```

Los datos de Mongo viven en el volumen `mongo-data`: sobreviven a `down`, `up --build` y reinicios
del servidor. Solo se pierden con `docker compose down -v`.

## Si algo falla

- **El certificado no sale**: revisar que el dominio apunte a la IP (`ping DOMINIO`) y que el puerto
  80 esté abierto en el firewall.
- **NGINX se reinicia en loop**: casi siempre es que no encuentra el certificado. Ver
  `docker compose -f docker-compose.prod.yml logs nginx` y repetir el paso 5.
- **La app no pasa a healthy**: `docker compose -f docker-compose.prod.yml logs app`. Si dice
  `Falta la variable de entorno JWT_SECRET`, revisar el `.env`.
- **El login responde bien pero no queda logueado**: se está entrando por `http://`. Con
  `NODE_ENV=production` la cookie solo viaja por `https://`.

## Si el servidor tiene 1 GB

Agregar 2 GB de swap antes del paso 6:

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```
