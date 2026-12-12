# TO DO

Por orden de prioridad. Las decisiones están en [DECISIONS.md](DECISIONS.md)

## Urgente

- [ ] Crear activos desde el frontend (solo `ADMIN`)

## Backend: después

- [ ] Recuperar los despliegues que se quedan a medias
- [ ] Qué hacer con los trades `FAILED`

## Hecho recientemente

- Pantalla Actividad (`/actividad`): órdenes con filtro y cancelación, trades con su liquidación y movimientos del efectivo. `/api/me/trades` trae el activo y el lado del usuario
- Pantalla Mi cartera (`/cartera`): valor total, posiciones, efectivo con ingresos, wallet (y crearla) y cuenta
- Navegación entre pantallas con React Router: Explorar (`/mercado`), Mi cartera (`/cartera`) y Actividad (`/actividad`) (Miguel)
- Pantalla de mercado: activos, gráfico de precios, libro de órdenes, últimos trades y formulario de orden (Miguel)
- Frontend con React y Vite: proxy de `/api`, login con Keycloak (PKCE), biblioteca de componentes y tema de login en español
- Liquidación en la blockchain de los trades, en orden, con recarga de ETH y eventos en `event_log`
- Comisión fija por orden que se abona a la plataforma (`FEE_INCOME`)
- Endpoints de mercado: libro agrupado por precio, trades de un activo e histórico de precios (Miguel)
- Crear y cancelar órdenes, con emparejamiento, reservas, comisión `FEE` y recotización de la plataforma
- Activos: listado, detalle y creación con las primeras órdenes de la plataforma; detalle de token (Miguel)
- `BigInteger` como cadena en el JSON, `Location` de los ingresos, eventos sin actor, errores de validación como `ProblemDetail` y SEUR fuera del script de despliegue (Miguel)
- Ejecutor único de blockchain: un hilo, nonce propio y hash calculado antes de enviar
