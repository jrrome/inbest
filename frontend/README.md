# inbest-frontend

SPA de Inbest hecha con React y Vite, en JavaScript.

## Requisitos

- Node 22 o superior
- pnpm 10

## Comandos

```bash
pnpm install
pnpm dev      # http://localhost:5173
pnpm build
pnpm lint
```

El puerto 5173 es fijo porque es la URL registrada en el client `inbest-frontend` de Keycloak.

Rutas con sesión: `/mercado` (Explorar), `/cartera` (Mi cartera) y `/actividad` (Actividad); `/` lleva a `/mercado`. Sin sesión, cualquier ruta muestra la bienvenida, y al entrar se vuelve a la ruta pedida.

## Configuración

- `.env.development` tiene la URL, el realm y el client de Keycloak. Para cambiarlos en tu máquina, crea `.env.development.local`, que no se sube al repositorio.
- `pnpm dev` hace de proxy de `/api` hacia `http://localhost:8080`. Para apuntar a otro backend: `INBEST_API_URL=http://... pnpm dev`.
- Keycloak (`localhost:8081`) se levanta con `docker compose up` desde la raíz del repositorio (ver `docs/KEYCLOAK.md`), y el backend desde `backend/`.

## Estructura

- `src/app/`: raíz de la aplicación, proveedores globales y pantallas de carga y error de la sesión. `App.jsx` tiene las rutas, `AppLayout.jsx` el marco de las pantallas con sesión (cabecera, navegación principal y cuenta) y `MessagePage.jsx` el aviso de las secciones que aún no están hechas y de las rutas que no existen.
- `src/auth/`: sesión con Keycloak. `useAuth()` da `status`, `user`, `login`, `register`, `logout` y `accountUrl` (consola de cuenta de Keycloak); `getAccessToken()` devuelve un token válido.
- `src/api/client.js`: `apiFetch`, que añade el token, reintenta una vez tras un 401 y convierte los `ProblemDetail` en `ApiError`.
- `src/api/useApiData.js`: `useApiData(path, { refreshMs, revision })`, que pide una ruta al montar y la refresca cada `refreshMs` mientras la pestaña está visible, porque el backend no avisa de los cambios.
- `src/api/useAssetCatalog.js`: activos por id y decimales de sus tokens, para las pantallas que solo reciben `assetId`. Cada token se pide una vez por sesión.
- `src/features/`: pantallas (`welcome`, `market`, `portfolio`, `activity`), cada una con sus componentes y recursos. `market` es la pantalla de mercado: activos, gráfico de precios, libro de órdenes, últimos trades y formulario de orden; los administradores crean activos desde ahí con Nuevo activo. `portfolio` es Mi cartera: valor total, posiciones, efectivo con ingresos, wallet y cuenta. `activity` es Actividad: órdenes (con cancelación), trades con su liquidación y movimientos del efectivo, en pestañas que se guardan en `?vista=`.
- `src/components/`: componentes reutilizables, cada uno en su carpeta con su `.module.css` e `index.js`. `src/components/index.js` los exporta todos. `Panel` es el bloque de vidrio con título de las pantallas y `DataState` pinta la carga, el error y el vacío de lo que devuelve `useApiData`.
- `src/lib/`: utilidades sin interfaz. `units.js` pasa cantidades entre tokens y unidades mínimas con `BigInt`, y `format.js` formatea euros, tokens y fechas en español.
- `src/dev/`: escaparate de componentes en `http://localhost:5173/componentes`. Solo existe con `pnpm dev`; no llega al build.
- `src/styles/tokens.css`: paleta, tipografía, espaciado, radios y sombras de la dirección Jade ahumado.
- `src/styles/base.css`: reset, fondo, foco visible y utilidades globales.
- `src/styles/table.module.css`: tablas de datos de las pantallas.
- `src/styles/surfaces.module.css`: superficies (vidrio, popover, acción principal) que los componentes reutilizan con `composes`.

## Estilo y accesibilidad

- Estilos con CSS Modules sobre las variables de `tokens.css`. No hay valores sueltos en los componentes.
- Los controles interactivos se construyen sobre React Aria Components, que resuelve teclado, foco y ARIA.
- Los iconos son de `lucide-react`, que los oculta a los lectores de pantalla por defecto. Un botón con solo icono usa `IconButton`, que exige `label`.
- Los avisos se lanzan con `showToast` y los errores no se cierran solos.
- `pnpm lint` aplica las reglas `jsx-a11y` de oxlint.
- Los textos cumplen WCAG 2.2 AA (4,5:1) y los bordes de los controles 3:1.
