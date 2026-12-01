# TO DO

Por orden de prioridad. Las decisiones están en [DECISIONS.md](DECISIONS.md)

## Urgente

- [ ] Inicializar el proyecto Vite en `frontend/` (puerto 5173)
- [ ] Proxy de Vite `/api` → `http://localhost:8080` (el backend no tiene CORS)
- [ ] Login con Keycloak (Authorization Code + PKCE, client `inbest-frontend`) y `Authorization: Bearer` en las llamadas
- [ ] Pantallas: perfil, efectivo (saldo, ingresos, movimientos), wallet, cartera (posiciones), mercado y órdenes
- [ ] `AssetService` y `AssetController` para `GET /api/assets` y `/{id}`. El DTO y las consultas de bid/ask y último trade ya están (cca378c), pero falta el endpoint

## Backend: camino de la demo

- [ ] Separar el despliegue: `TokenService.deploy` devuelve `DeployedToken` sin tocar la BD
- [ ] Crear activo: `POST /api/assets` (token, activo, posición del sistema y primeras órdenes con `MatchingEngine.requote`)
- [ ] Cancelar órdenes: `DELETE /api/me/orders/{id}` con `MatchingEngine.cancel`, bloqueando antes el activo
- [ ] Liquidación: cola de trades, `transfer` firmado por el vendedor, estado del trade
- [ ] Recarga de ETH antes de vender, cobrada en euros

## Backend: después

- [ ] WAL fase 1: `operation_id`, eventos en su propia transacción, guardar la transacción firmada y su hash antes de enviar (el ejecutor ya los calcula)
- [ ] WAL fase 2: proceso que recupera las operaciones sin terminar
- [ ] Eventos del despliegue: solicitado, confirmado, fallido (`TokenService`)
- [ ] Decidir qué otros eventos de negocio se registran
- [ ] Quitar el comentario "para continuar…" de `TokenService`
- [ ] `GET /api/tokens/{id}`, ahora comentado en `TokenController`
- [ ] `GET /api/users/{id}`: solo admin o solo datos públicos
- [ ] `dto.Event.from` falla si el evento no tiene actor
- [ ] Revisar `@Valid` y el `ExceptionHandler` en `UserController`
- [ ] El `Location` de `POST /api/me/cash/deposits` apunta a una ruta que no existe
- [ ] Quitar SEUR de `DeployTokens.s.sol`

## Hecho recientemente

- Crear órdenes con emparejamiento, reservas, comisión `FEE`, precio de referencia y recotización de la plataforma
- Ejecutor único de blockchain: un hilo, nonce propio y hash calculado antes de enviar (5913a82)
- Lectura de efectivo, ingresos, movimientos, órdenes, trades y posiciones del usuario (Miguel, 24-25 nov)

## Por decidir

- [ ] ¿Las comisiones se abonan en la cuenta de efectivo de la plataforma? Ahora solo se cobran al comprador
- [ ] Framework sobre Vite
- [ ] ¿La primera recarga de ETH es gratis? (columna `funded_at`)
