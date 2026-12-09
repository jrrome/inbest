# TO DO

Por orden de prioridad. Las decisiones están en [DECISIONS.md](DECISIONS.md)

## Urgente

- [ ] Inicializar el proyecto Vite en `frontend/` (puerto 5173)
- [ ] Proxy de Vite `/api` → `http://localhost:8080` (el backend no tiene CORS)
- [ ] Login con Keycloak (Authorization Code + PKCE, client `inbest-frontend`) y `Authorization: Bearer` en las llamadas
- [ ] Pantallas: perfil, efectivo (saldo, ingresos, movimientos), wallet, cartera (posiciones), mercado y órdenes

## Backend: después

- [ ] Recuperar los despliegues que se quedan a medias
- [ ] Qué hacer con los trades `FAILED`

## Hecho recientemente

- Liquidación en la blockchain de los trades, en orden, con recarga de ETH y eventos en `event_log`
- Comisión fija por orden que se abona a la plataforma (`FEE_INCOME`)
- Endpoints de mercado: libro agrupado por precio, trades de un activo e histórico de precios (Miguel)
- Crear y cancelar órdenes, con emparejamiento, reservas, comisión `FEE` y recotización de la plataforma
- Activos: listado, detalle y creación con las primeras órdenes de la plataforma; detalle de token (Miguel)
- `BigInteger` como cadena en el JSON, `Location` de los ingresos, eventos sin actor, errores de validación como `ProblemDetail` y SEUR fuera del script de despliegue (Miguel)
- Ejecutor único de blockchain: un hilo, nonce propio y hash calculado antes de enviar
