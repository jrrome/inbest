# Endpoints

## Autenticación

El backend es un resource server: no tiene login propio. El frontend obtiene un
access token de Keycloak (client `inbest-frontend`, Authorization Code con PKCE) y
lo envía en cada petición:

```
Authorization: Bearer <access_token>
```

El usuario local se crea la primera vez que llega un token suyo. Los detalles
están en [KEYCLOAK.md](KEYCLOAK.md) y las convenciones de rutas en la decisión 9 de
[DECISIONS.md](DECISIONS.md).

Las listas devuelven un `Page` de Spring (`content`, `totalElements`, `totalPages`,
`number`, `size`...) y aceptan `?page=`, `?size=` y `?sort=`. Por defecto, 20
elementos del más reciente al más antiguo.

## Implementados

### Usuario

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me` | Perfil del usuario autenticado |
| `GET` | `/api/users/{id}` | Perfil de un usuario. Público, pendiente de restringir |

### Efectivo

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me/cash` | Cuenta de efectivo y saldo |
| `POST` | `/api/me/cash/deposits` | Ingresar euros. Cuerpo: `{ "amount": 100.00 }`, máximo 100.000 |
| `GET` | `/api/me/cash/transactions` | Movimientos de la cuenta, paginados |

### Wallet

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me/wallet` | Wallet del usuario. 404 si no tiene |
| `POST` | `/api/me/wallet` | Crear la wallet. Cuerpo opcional: `{ "name": "..." }`. 409 si ya tiene una |
| `GET` | `/api/users/{id}/wallet` | Wallet de un usuario. Solo admin |

### Cartera y operaciones

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me/positions` | Posiciones del usuario |
| `GET` | `/api/me/orders` | Órdenes del usuario, paginadas. Filtro opcional `?status=` |
| `GET` | `/api/me/trades` | Trades en los que el usuario compra o vende, paginados |

### Tokens

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/tokens` | Desplegar un token. Solo admin |

## Pendientes

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/assets` | Activos con precio de referencia, mejor bid/ask y último trade |
| `GET` | `/api/assets/{id}` | Un activo |
| `POST` | `/api/assets` | Crear un activo: token, posición del sistema y órdenes de la plataforma. Solo admin |
| `POST` | `/api/me/orders` | Crear una orden límite. 409 `WALLET_REQUIRED` sin wallet |
| `DELETE` | `/api/me/orders/{id}` | Cancelar una orden |
| `GET` | `/api/tokens/{id}` | Un token |
