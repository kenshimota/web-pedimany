# web-pedimany

Aplicación web instalable (PWA) de Pedimany para la gestión de citas de manicura, clientas, catálogo de servicios y cobros por tienda.

## Requisitos

- Node.js 22.12 o superior.
- npm 10 o superior.

## Configuración

1. Instalar dependencias:

   ```sh
   npm install
   ```

2. Crear `.env` a partir de `.env.example` (nunca versionar `.env`):

   ```sh
   cp .env.example .env
   ```

   `VITE_API_BASE_URL=/` usa el mismo origen: en producción el proxy enruta `/api` hacia la API y en desarrollo Vite reenvía `/api` a `VITE_API_PROXY_TARGET` (por defecto `http://localhost:3000`). También se acepta una URL absoluta HTTPS (HTTP solo en `localhost`).

3. Iniciar en desarrollo:

   ```sh
   npm run dev
   ```

## Comandos

| Comando                   | Descripción                                                   |
| ------------------------- | ------------------------------------------------------------- |
| `npm run dev`             | Servidor de desarrollo con HMR y proxy local de `/api`.       |
| `npm run build`           | Verifica tipos y compila `dist/` con manifest y service worker. |
| `npm run preview`         | Sirve localmente la compilación de producción.                |
| `npm run typecheck`       | Verifica tipos de `src/` y configuración.                     |
| `npm run lint`            | Ejecuta Oxlint sobre `src/`.                                  |
| `npm run format`          | Formatea archivos `*.ts` y `*.tsx` con Prettier.              |
| `npm run format:check`    | Verifica el formato sin modificar archivos.                   |
| `npm test`                | Ejecuta las pruebas con Vitest.                               |
| `npm run test:watch`      | Ejecuta Vitest en modo watch.                                 |
| `npm run icons:generate`  | Regenera los iconos PWA desde el icono de marca.              |
| `npm run verify`          | Ejecuta lint, formato, tipos, pruebas y build.                |

## API

Consume la API del repositorio [api-pedimany](https://github.com/kenshimota/api-pedimany) bajo `/api/v1`.

La URL base se configura con `VITE_API_BASE_URL` y se valida al iniciar la app: no puede estar vacía, no admite credenciales, query ni fragmentos, y usa HTTPS salvo en `localhost` para desarrollo local. No se versionan URLs, tokens ni credenciales reales.

## PWA e identidad visual

- `vite-plugin-pwa` genera `manifest.webmanifest` y el service worker en `npm run build`; la app registra el service worker en producción con actualización automática.
- Los iconos PWA viven en `public/icons/` y se generan con `npm run icons:generate` desde `public/brand/pedimany-icon.png`.
- Los tokens de color y tipografía están en `src/styles/tokens.css`; la guía de marca completa está en [docs/DESIGN.md](docs/DESIGN.md).

## Pipeline de despliegue

El workflow `.github/workflows/ci.yml` ejecuta `npm run verify` en cada pull request y push a `dev`/`main`, y despliega al publicar un tag con formato `X.Y.Z` donde cada componente va de `0` a `99` (por ejemplo `0.0.1`; sin prefijo `v` ni sufijos). El skill `.opencode/skills/deploy-contabo/SKILL.md` documenta el flujo y sus scripts calculan la siguiente versión con acarreo.

El job `deploy` corre en el runner self-hosted con label `contabo`, construye la imagen `pedimany-web:X.Y.Z` (y `:latest`) con `VITE_API_BASE_URL=/`, recrea el contenedor `pedimany-web` en la red `strixcryptoapp` escuchando en `127.0.0.1:3005:80` y verifica `GET /`.

Nginx en `https://pedimany.strixcryptoapp.site` enruta `/api` hacia la API en `127.0.0.1:3004` y el resto de rutas hacia este contenedor en `127.0.0.1:3005`.

## Flujo de trabajo

Las convenciones de código, dominio y el flujo de issues y PRs están documentados en [AGENTS.md](AGENTS.md).
