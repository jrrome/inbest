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

Las cantidades de tokens van en unidades mínimas (con 18 decimales, 1 token = 10^18) y salen como
cadena, porque no caben en un `number` de JavaScript.

Los errores son `ProblemDetail`. Los 409 llevan además un `code` para distinguir el motivo.

## Implementados

### Usuario

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me` | Perfil del usuario autenticado |
| `GET` | `/api/users/{id}` | Perfil público de un usuario: solo `username` |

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
| `GET` | `/api/me/orders/{id}` | Una orden del usuario |
| `POST` | `/api/me/orders` | Crear una orden límite y emparejarla (ver abajo) |
| `DELETE` | `/api/me/orders/{id}` | Cancelar una orden abierta. Devuelve la orden `CANCELLED` |
| `GET` | `/api/me/trades` | Trades en los que el usuario compra o vende, paginados |

### Crear una orden

```json
{ "assetId": 1, "side": "BUY", "quantity": "100000000000000000000", "price": 10.50 }
```

- `quantity` va en unidades mínimas del token, como cadena.
- `price` va en euros por token entero, con 8 decimales como máximo.
- La orden se empareja al crearla. La respuesta (201) trae su estado después de los trades: `PENDING`,
  `PARTIALLY_FILLED` o `FILLED`.
- Una compra reserva precio × cantidad más la comisión de compra a la plataforma (`inbest.fees.platform-transfer`).
  Lo que no se usa se libera cuando termina la orden.

Errores (409, con `code` en el cuerpo):

| `code` | Motivo |
|---|---|
| `WALLET_REQUIRED` | El usuario no tiene wallet |
| `INSUFFICIENT_CASH` | No hay efectivo disponible para la reserva |
| `INSUFFICIENT_TOKENS` | No hay tokens disponibles para vender |
| `SELF_TRADE` | La orden cruzaría con otra orden abierta del mismo usuario |

Si el activo no existe, devuelve 404. Si los datos no son válidos, 400.

Al cancelar, una orden que ya no está abierta devuelve 409 con `code` `ORDER_NOT_OPEN`, y una que no existe o
es de otro usuario, 404.

### Activos y tokens

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/assets` | Activos con precio de referencia, mejor bid/ask y último trade, paginados |
| `GET` | `/api/assets/{id}` | Un activo |
| `POST` | `/api/assets` | Crear un activo (ver abajo). Solo admin |
| `GET` | `/api/tokens/{id}` | Un token |
| `POST` | `/api/tokens` | Desplegar un token. Solo admin |

### Crear un activo

```json
{ "name": "Inbest Demo", "symbol": "IND", "description": "...", "initialSupply": 100000, "price": 10.00,
  "spread": 0.02, "priceImpact": 0.5, "maxQuoteSize": 1000 }
```

- `initialSupply` y `maxQuoteSize` van en tokens enteros, no en unidades mínimas.
- `spread` y `priceImpact` son fracciones: 0.02 es un 2 %.
- Despliega el token, da toda la emisión a la plataforma y coloca sus primeras órdenes de compra y de venta.
- Si el símbolo ya existe, devuelve 409 con `code` `SYMBOL_ALREADY_EXISTS`.
