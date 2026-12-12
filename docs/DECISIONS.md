# Decisiones de diseño ya definitivas

## 1. Efectivo

El efectivo es EUR simulado y se guarda en `cash_accounts`.

## 2. Precio de referencia

`assets.price` es el precio de referencia. El admin fija el precio de emisión y puede corregirlo.

- Cada trade de la plataforma lo ajusta según `price_impact` (k) y la emisión inicial (Q_0):
  - si la plataforma compra q: precio × (1 − k·q/Q_0)
  - si la plataforma vende q: precio × (1 + k·q/Q_0)
- Se muestran el precio de referencia, el último trade y el mejor bid/ask. Las posiciones se valoran al precio de referencia.

## 3. Mercado

Libro de órdenes entre usuarios, con la plataforma como creador de mercado permanente.

- Al crear un activo, toda la emisión va a la wallet del sistema.
- Las órdenes de la plataforma son órdenes normales del libro, a ±spread/2 del precio de referencia:
  - ask = precio × (1 + spread/2)
  - bid = precio × (1 − spread/2)
- Cada orden de la plataforma está limitada por `max_quote_size` y por su inventario o su efectivo. El efectivo de la 
plataforma es finito.
- La plataforma recotiza después de cada trade suyo.
- Solo hay órdenes límite.
- El emparejamiento se hace al crear la orden, con bloqueo pesimista por activo.
- El trade se ejecuta al precio de la orden que ya estaba en el libro.
- No se permite cruzar órdenes propias.
- Cancelar una orden libera lo que tenía reservado.

## 4. Custodia de claves

La plataforma custodia las claves privadas de los usuarios con cifrado en sobre:

- Cada wallet tiene su DEK, que cifra la clave privada con AES-256-GCM.
- La DEK se cifra con la clave maestra (KEK) indicada en `kek_version`.
- La KEK está en `INBEST_WALLET_MASTER_KEY`, en lugar de un KMS. El valor por defecto solo vale para desarrollo.
- La dirección de la wallet es la AAD.
- Para rotar la KEK solo hay que volver a cifrar las DEK.

La wallet del sistema es la cuenta admin y no guarda clave en la base de datos.

## 5. Liquidación

La transferencia del token la firma el vendedor con un `transfer` ERC-20. No hace falta cambiar el contrato.

- El emparejamiento aplica el trade en la base de datos al momento. La liquidación en la blockchain va después, en `SettlementService`.
- Un proceso periódico (`inbest.settlement.poll-interval-seconds`) liquida los trades de uno en uno y en orden de id, porque un comprador puede revender antes de que su compra llegue a la cadena.
- Cuando vende la plataforma, firma la cuenta admin. Cuando vende un usuario, se descifra su clave y antes se le recarga ETH si hace falta (ver decisión 7).
- Estados: `PENDING` → `SUBMITTED` → `CONFIRMED` o `FAILED`. Si algo falla, la ronda se para y el trade se retoma en la siguiente.
- Si la transferencia se revierte, el trade queda `FAILED` y no se deshace en la base de datos. De momento se revisa a mano.

## 6. Emisión

El token se mintea entero en el constructor del contrato. Desplegarlo y emitir la supply es una única transacción, así que crear un activo es síncrono.

## 7. Gas

En la blockchain, el gas lo paga en ETH quien firma la transacción, pero el ETH siempre lo pone la plataforma. El usuario nunca ve el gas: paga una comisión fija en euros por orden (`inbest.fees.transfer`), como en un bróker. Cada orden que acaba en transferencias paga una:

- **Compra a la plataforma:** firma el admin y la comisión la paga el comprador.
  - Se reserva al crear la orden, junto con precio × cantidad.
  - Se cobra una vez por orden, en su primer trade contra la plataforma.
  - Si la orden nunca opera con la plataforma, se libera.
- **Venta de un usuario** (a otro usuario o a la plataforma): firma el vendedor y la comisión la paga él.
  - Se descuenta de lo que cobra en el primer trade de la orden, así que no hay que reservarla y nunca se queda sin cobrar.
  - Si ese trade vale menos que la comisión, se cobra solo su importe.
- En un trade entre usuarios, el comprador no paga comisión.
- El vendedor firma con su wallet, así que necesita ETH para el gas:
  - Al crear la wallet no se le envía ETH (ver decisión 8).
  - Si antes de liquidar una venta su saldo no cubre el límite de gas, el admin le recarga hasta 0,01 ETH (`inbest.wallet.top-up-eth`). La recarga no se cobra. El saldo se consulta en la blockchain; no hay columna.
- La comisión es un movimiento `FEE` de la cuenta de efectivo del usuario y se abona en la de la plataforma como `FEE_INCOME`, ligado al mismo trade.
- Con unos 35.000–52.000 de gas por `transfer` y ~1 gwei en Anvil, el gas real de una venta son unos 0,15 € a 3000 €/ETH: la comisión lo cubre.
- Los `transfer` de los usuarios se firman con un límite de gas ajustado (unos 100.000), no con `DefaultGasProvider`. Así el saldo de ETH que exige el nodo por adelantado es pequeño.

## 8. Wallet

La wallet es opcional y cada usuario tiene como mucho una (`uq_wallets_user`).

- Se crea con `POST /api/me/wallet`, no al darse de alta. Así el alta no depende de la blockchain y no se gasta ETH en quien solo mira.
- Crearla no toca la blockchain: la dirección se deriva del par de claves generado en local.
- Las acciones que mueven tokens (crear órdenes) exigen tenerla. Ver el mercado, ingresar euros y consultar saldos, no.
- No hay columna `has_wallet`: tener wallet es tener una fila en `wallets`.

## 9. Rutas

- `/api/me/...` para lo privado del usuario autenticado: el usuario sale del JWT y no se puede pedir lo de otro.
- `/api/users/{id}/...` solo para endpoints de admin (`@PreAuthorize("hasRole('ADMIN')")`) o datos públicos.
- Sin token solo se puede leer el mercado: los `GET` de `/api/assets` y `/api/tokens`, que no identifican a ningún usuario. Los perfiles de `/api/users/{id}` piden token, porque con ids consecutivos se podría sacar la lista de usuarios.
- Cada controlador agrupa un recurso, aunque tenga rutas de los dos tipos.

## 10. Diario de eventos (`event_log`)

`event_log` es auditoría de las operaciones que escriben en la blockchain. La traza técnica va al log de la aplicación.

- Eventos: `TOKEN_DEPLOY`, `WALLET_CREATE`, `SETTLEMENT_CONFIRMED`, `SETTLEMENT_FAILED` y `TOP_UP_SENT`.
- Órdenes, trades, ingresos y comisiones no se registran: ya tienen su historia en sus tablas.
- El nonce lo gestiona la aplicación, con un único hilo que escribe en la blockchain.
- Si un despliegue se queda a medias (el token está en la cadena pero no en la base de datos), de momento se arregla a mano.

## 11. Frontend

El frontend es una SPA hecha con React y Vite, sin meta-framework (Next, Remix...), en `frontend/`.

- JavaScript, con pnpm como gestor de paquetes.
- Estilos con CSS Modules sobre variables CSS (`src/styles/tokens.css`), sacadas de la dirección Jade ahumado del Figma.
- Los controles interactivos se construyen sobre React Aria Components para cumplir WCAG 2.2 AA.

- Se sirve en `http://localhost:5173`, que es la URL registrada en el client `inbest-frontend` de Keycloak.
- El login usa Authorization Code con PKCE contra `inbest-frontend`, con `keycloak-js`. El backend solo valida el access token que llega en `Authorization: Bearer`.
- Los formularios de login y registro son las páginas de Keycloak, en español. La SPA no ve nunca la contraseña.
- Los tokens se guardan en `sessionStorage`: la sesión sobrevive a una recarga pero no a cerrar la pestaña. `localStorage` la compartiría entre pestañas y la mantendría tras cerrar el navegador, algo que no queremos en una app financiera.
- El access token se renueva bajo demanda, antes de cada petición, para que la caducidad por inactividad de Keycloak (30 min) cierre la sesión.
- En desarrollo, Vite hace de proxy de `/api` hacia el backend, que no tiene CORS configurado.
- La navegación usa React Router en modo declarativo (`BrowserRouter` y `<Routes>` en `src/app/App.jsx`), sin loaders: cada pantalla pide sus datos. Las rutas siguen el Figma: Explorar (`/mercado`), Mi cartera (`/cartera`) y Actividad (`/actividad`).
- La ilustración de la pantalla de bienvenida es el shader del Figma, con `@figma/expressive-components` (WebGPU). Sin WebGPU se ve el color base del panel.

## 12. Documentación de la API

El contrato de la API se genera desde el código con springdoc-openapi: `/v3/api-docs` (OpenAPI 3.1) y Swagger UI en `http://localhost:8080/swagger-ui.html`, abiertos sin token.

- Los esquemas salen de los records de `model/dto`, así que no se desfasan. Los `BigInteger` se documentan como cadena, igual que salen en el JSON.
- Swagger UI no hace login: se pega en *Authorize* un access token obtenido con el client `inbest-dev` (ver `docs/KEYCLOAK.md`). Un login con Keycloak desde Swagger obligaría a registrar otro origen y otra URL de redirección en el realm.
- `docs/API.md` se queda con lo que el esquema no cuenta: las convenciones, el significado de los `code` de los 409 y las reglas de negocio de cada endpoint.
