# TO DO

Por orden de prioridad. Las decisiones están en [DECISIONS.md](DECISIONS.md)

## Urgente

- [ ] Inicializar el proyecto Vite en `frontend/` (puerto 5173)
- [ ] Proxy de Vite `/api` → `http://localhost:8080` (el backend no tiene CORS)
- [ ] Login con Keycloak (Authorization Code + PKCE, client `inbest-frontend`) y `Authorization: Bearer` en las llamadas
- [ ] Pantallas: perfil, efectivo (saldo, ingresos, movimientos), wallet, cartera (posiciones), mercado y órdenes

## Backend: camino de la demo

- [ ] Revisión de los trades `FAILED`: ahora solo quedan en el log y en la tabla

## Backend: después

- [ ] WAL fase 1: `operation_id`, eventos en su propia transacción, guardar la transacción firmada y su hash antes de enviar (el ejecutor ya los calcula)
- [ ] WAL fase 2: proceso que recupera las operaciones sin terminar
- [ ] Eventos del despliegue: solicitado, confirmado, fallido (`TokenService`)
- [ ] Decidir qué otros eventos de negocio se registran
- [ ] Quitar el comentario "para continuar…" de `TokenService`

## Hecho recientemente

- Liquidación en la blockchain de los trades, en orden, con recarga de ETH cobrada en euros y recuperación de los que quedaron a medias
- Endpoints de mercado: libro agrupado por precio, trades de un activo e histórico de precios (Miguel)
- Crear y cancelar órdenes, con emparejamiento, reservas, comisión `FEE` y recotización de la plataforma
- Activos: listado, detalle y creación con las primeras órdenes de la plataforma; detalle de token (Miguel)
- `BigInteger` como cadena en el JSON, `Location` de los ingresos, eventos sin actor, errores de validación como `ProblemDetail` y SEUR fuera del script de despliegue (Miguel)
- Ejecutor único de blockchain: un hilo, nonce propio y hash calculado antes de enviar

## Por decidir

- [ ] ¿Las comisiones se abonan en la cuenta de efectivo de la plataforma? Ahora solo se cobran al comprador
- [ ] Framework sobre Vite
- [ ] ¿La primera recarga de ETH es gratis? (columna `funded_at`)
