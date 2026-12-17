# Endpoints

## Autenticación

El backend es un resource server: no tiene login propio. El frontend obtiene un
access token de Keycloak (client `inbest-frontend`, Authorization Code con PKCE) y
lo envía en cada petición:

```
Authorization: Bearer <access_token>
```

Los `GET` de activos y tokens (datos de mercado) no piden token; el resto, sí. El usuario local se crea la primera vez
que llega un token suyo. Los detalles
están en [KEYCLOAK.md](KEYCLOAK.md) y las convenciones de rutas en la decisión 9 de
[DECISIONS.md](DECISIONS.md).

Los campos de cada petición y respuesta, los valores de los enums y los parámetros de cada ruta están en Swagger UI,
`http://localhost:8080/swagger-ui.html` con el backend arrancado, y en JSON en `/v3/api-docs`. Para probar las rutas,
pega en *Authorize* un access token obtenido como en la sección 10 de [KEYCLOAK.md](KEYCLOAK.md). Este documento
recoge lo que el esquema no explica (decisión 12).

Las listas devuelven un `Page` de Spring (`content`, `totalElements`, `totalPages`,
`number`, `size`...) y aceptan `?page=`, `?size=` y `?sort=`. Por defecto, 20
elementos del más reciente al más antiguo.

Las cantidades de tokens van en unidades mínimas (con 18 decimales, 1 token = 10^18) y salen como
cadena, porque no caben en un `number` de JavaScript.

Los errores son `ProblemDetail`. Los 409 llevan además un `code` para distinguir el motivo.

Cada cliente (usuario o, sin token, IP) tiene un límite de lecturas y otro de escrituras (decisión 13). Al pasarlo, la
respuesta es 429 con `Retry-After` en segundos. Todas las respuestas de `/api` llevan `X-RateLimit-Limit` y
`X-RateLimit-Remaining`.

## Implementados

### Usuario

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me` | Perfil del usuario autenticado |
| `GET` | `/api/users/{id}` | Perfil de un usuario: solo `username` |

### Efectivo

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/me/cash` | Cuenta de efectivo y saldo: `availableCash`, `reservedCash` (órdenes de compra) y `pendingCash` (ventas sin confirmar en la blockchain) |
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
| `GET` | `/api/me/positions` | Posiciones del usuario: `availableQuantity`, `reservedQuantity` (órdenes de venta) y `pendingQuantity` (compras sin confirmar, que no se pueden vender). `value` las incluye todas |
| `GET` | `/api/me/orders` | Órdenes del usuario, paginadas. Filtro opcional `?status=` |
| `GET` | `/api/me/orders/{id}` | Una orden del usuario |
| `POST` | `/api/me/orders` | Crear una orden límite y emparejarla (ver abajo) |
| `DELETE` | `/api/me/orders/{id}` | Cancelar una orden abierta. Devuelve la orden `CANCELLED` |
| `GET` | `/api/me/trades` | Trades en los que el usuario compra o vende, paginados. Cada uno trae `assetId`, `side` (si el usuario compró o vendió) y `orderId` (su orden) |

### Crear una orden

```json
{ "assetId": 1, "side": "BUY", "quantity": "100000000000000000000", "price": 10.50 }
```

- `quantity` va en unidades mínimas del token, como cadena.
- `price` va en euros por token entero, con 8 decimales como máximo.
- La orden se empareja al crearla. La respuesta (201) trae su estado después de los trades: `PENDING`,
  `PARTIALLY_FILLED` o `FILLED`.
- Una compra reserva precio × cantidad más la comisión (`inbest.fees.transfer`), que solo se cobra si opera con la
  plataforma. Lo que no se usa se libera cuando termina la orden.
- Una venta paga la misma comisión, descontada de lo que cobra en su primer trade.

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
| `GET` | `/api/assets/{id}/book` | Libro de órdenes agrupado por precio (ver abajo) |
| `GET` | `/api/assets/{id}/trades` | Trades del activo, paginados y sin identificar a los usuarios. Ignora `?sort=` |
| `GET` | `/api/assets/{id}/prices` | Histórico de precios en velas (ver abajo) |
| `POST` | `/api/assets` | Crear un activo (ver abajo). Solo admin |
| `GET` | `/api/tokens/{id}` | Un token |
| `POST` | `/api/tokens` | Desplegar un token. Solo admin |

### Reconciliación

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/reconciliation` | Último informe de diferencias entre la base de datos y la blockchain. Solo admin |
| `POST` | `/api/reconciliation` | Comprobar ahora y devolver el informe. Solo admin |

Cada diferencia trae `type` (`ORPHAN_DEPLOYMENT`, `TOKEN_NOT_ON_CHAIN`, `SUPPLY_MISMATCH`, `BALANCE_MISMATCH` o
`UNSETTLED_TRADE`), `subject`, `detail` y `since`, la primera comprobación en que apareció.

### Datos de mercado

`GET /api/assets/{id}/book` acepta `?depth=`, los precios que se devuelven de cada lado (de 1 a 100, por defecto 20).
El mejor precio va primero y `quantity` es lo que queda por ejecutar a ese precio:

```json
{ "assetId": 1, "bids": [{ "price": 9.90, "quantity": "5000000000000000000" }],
  "asks": [{ "price": 10.10, "quantity": "1000000000000000000" }] }
```

`GET /api/assets/{id}/prices` acepta `?interval=` (`MINUTE`, `FIVE_MINUTES`, `HOUR` o `DAY`, por defecto `HOUR`) y
`?limit=`, los intervalos que se miran hacia atrás (de 1 a 500, por defecto 100). Devuelve una vela por intervalo, de la
más antigua a la más reciente. Las velas salen de los trades: un intervalo sin trades no aparece.

```json
[{ "start": "2026-12-01T18:00:00Z", "open": 10.00, "high": 10.20, "low": 9.95, "close": 10.10,
   "volume": "7000000000000000000" }]
```

Si el activo no existe, los tres devuelven 404. Si los parámetros no son válidos, 400.

### Crear un activo

```json
{ "name": "Inbest Demo", "symbol": "IND", "description": "...", "initialSupply": 100000, "price": 10.00,
  "spread": 0.02, "priceImpact": 0.5, "maxQuoteSize": 1000 }
```

- `initialSupply` y `maxQuoteSize` van en tokens enteros, no en unidades mínimas.
- `spread` y `priceImpact` son fracciones: 0.02 es un 2 %.
- Despliega el token, da toda la emisión a la plataforma y coloca sus primeras órdenes de compra y de venta.
- Si el símbolo ya existe, devuelve 409 con `code` `SYMBOL_ALREADY_EXISTS`.
