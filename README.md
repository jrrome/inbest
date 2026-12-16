<div align="center">

<img src="docs/images/banner.png" alt="inbest: trade tokenized assets and settle them on-chain" width="100%">

<h3>Trade tokenized assets. Settle every trade on-chain.</h3>

<p>
  A full-stack investing simulator with a live order book, a platform market maker,<br>
  custodial wallets and ERC-20 settlement on a local Ethereum chain.
</p>

<p>
  <img alt="Java 25" src="https://img.shields.io/badge/Java-25-E76F00?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.1" src="https://img.shields.io/badge/Spring_Boot-4.1-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Keycloak 26" src="https://img.shields.io/badge/Keycloak-26-4D4D4D?style=flat-square&logo=keycloak&logoColor=white">
  <img alt="Solidity 0.8" src="https://img.shields.io/badge/Solidity-0.8-363636?style=flat-square&logo=solidity&logoColor=white">
  <img alt="Anvil" src="https://img.shields.io/badge/Anvil-local_chain-3C3C3D?style=flat-square&logo=ethereum&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white">
</p>

<p>
  <a href="#-features"><b>Features</b></a> ·
  <a href="#-how-the-market-works"><b>How it works</b></a> ·
  <a href="#-architecture"><b>Architecture</b></a> ·
  <a href="#-quick-start"><b>Quick start</b></a> ·
  <a href="#-api"><b>API</b></a> ·
  <a href="#-roadmap"><b>Roadmap</b></a>
</p>

<img src="docs/images/tour.gif" alt="A tour of inbest: switching between assets in the market, then the portfolio and the activity screens" width="100%">

</div>

<br>

> [!NOTE]
> inbest is a **simulation** built as a university project. Cash is simulated EUR, the blockchain is a local [Anvil](https://getfoundry.sh) node and the default keys are well-known development values. The interface is in Spanish; the screenshots use demo data.

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>📈 A live market</h4>
      Order book grouped by price, recent trades and a price chart (1H to 1Y), refreshed while the tab is visible.
    </td>
    <td width="50%" valign="top">
      <h4>🤖 A platform market maker</h4>
      The platform always quotes a bid and an ask around each asset's reference price and requotes after every trade.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>⛓️ On-chain settlement</h4>
      Every trade becomes an ERC-20 <code>transfer</code>, tracked from <code>PENDING</code> to <code>CONFIRMED</code> with its transaction hash.
    </td>
    <td valign="top">
      <h4>🔐 Custodial wallets</h4>
      Private keys are encrypted with envelope encryption (AES-256-GCM): a key per wallet, wrapped by a master key.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>💶 Cash, reservations and fees</h4>
      Deposits, cash reserved by open orders and a fixed fee per order that pays for gas, like a broker.
    </td>
    <td valign="top">
      <h4>🛂 Single sign-on</h4>
      Keycloak with Authorization Code + PKCE, <code>USER</code> and <code>ADMIN</code> roles and a Spanish login theme.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🛠️ Admin tools</h4>
      List a new asset (deploy and mint in a single transaction) and correct its market parameters with JSON Patch.
    </td>
    <td valign="top">
      <h4>♿ Accessible by default</h4>
      Built on React Aria: keyboard navigation, screen reader labels, focus management and a skip link on every screen.
    </td>
  </tr>
</table>

### Explore the market

Pick an asset to see its reference price, best bid and ask, the order book and the last trades, and place a limit order from the same screen.

<img src="docs/images/market.png" alt="Market screen with the asset list, price chart, order form, order book and recent trades" width="100%">

### Buy, and watch it settle

Orders are matched as soon as you send them. A background worker then settles each trade on the chain, in order, and the activity screen shows its status and transaction hash.

<img src="docs/images/trade.gif" alt="Buying 150 CASA tokens: the order fills, a toast confirms it and the trade appears as confirmed in the activity screen" width="100%">

<table>
  <tr>
    <td width="50%"><img src="docs/images/portfolio.png" alt="Portfolio with positions, cash, wallet and account"></td>
    <td width="50%"><img src="docs/images/activity-trades.png" alt="Activity screen listing trades with their settlement status and transaction"></td>
  </tr>
  <tr>
    <td align="center"><b>Portfolio</b>: total value, positions, cash and wallet</td>
    <td align="center"><b>Activity</b>: orders, trades with settlement and cash movements</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/create-asset.png" alt="Dialog to create a new asset with supply, issue price, spread and price impact"></td>
    <td width="50%"><img src="docs/images/welcome.png" alt="Landing page with a live market preview"></td>
  </tr>
  <tr>
    <td align="center"><b>New asset</b> (admins): previews the platform's first quotes</td>
    <td align="center"><b>Landing page</b>: the market, live, before you sign in</td>
  </tr>
</table>

<img src="docs/images/mobile.png" alt="inbest on a phone: landing page, asset list and order form" width="100%">

## 🧮 How the market works

Each asset has a **reference price** $P$, set by the admin when it is listed. The platform is a permanent market maker: when an asset is created it receives the whole supply and places two ordinary limit orders around $P$, with spread $s$:

$$
\text{ask} = P\left(1 + \tfrac{s}{2}\right) \qquad \text{bid} = P\left(1 - \tfrac{s}{2}\right)
$$

Every platform trade of $q$ tokens moves the reference price according to the asset's price impact $k$ and its initial supply $Q_0$, and the platform requotes:

$$
P \leftarrow P\left(1 + k \cdot \tfrac{q}{Q_0}\right) \text{ when the platform sells} \qquad P \leftarrow P\left(1 - k \cdot \tfrac{q}{Q_0}\right) \text{ when it buys}
$$

- **Limit orders only**, matched on creation with a pessimistic lock per asset, at the price of the order already in the book. You can't trade against yourself.
- **Reservations**: a buy order reserves its cash (plus the fee) and a sell order its tokens; cancelling releases them.
- **Fees**: every order that leads to an on-chain transfer pays a fixed €0.50 (`inbest.fees.transfer`), charged as `FEE` and credited to the platform as `FEE_INCOME`. It covers the gas, so users never deal with ETH. In a trade between two users, only the seller pays it.
- **Settlement**: trades are applied to the database at once and settled on-chain afterwards, one at a time and in id order, because a buyer can resell before the purchase reaches the chain. The seller signs the `transfer`; if their wallet can't cover the gas, the platform first tops it up to 0.01 ETH.

The full list of decisions, with their reasons, is in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## 🧱 Architecture

```mermaid
flowchart LR
    user(["👤 Investor"])

    subgraph FE["Frontend · React 19 + Vite"]
        spa["SPA<br/>React Router · React Aria"]
    end

    subgraph BE["Backend · Spring Boot 4"]
        api["REST API<br/>/api/**"]
        engine["Matching engine<br/>+ platform market maker"]
        settle["Settlement worker"]
        exec["Blockchain executor<br/>one thread · own nonce"]
    end

    kc["Keycloak 26<br/>OIDC + PKCE"]
    db[("PostgreSQL 18<br/>Flyway migrations")]
    chain[("Anvil<br/>ERC-20 tokens")]

    user --> spa
    spa -->|sign in| kc
    spa -->|"/api + JWT"| api
    api -.->|JWKS| kc
    api --> engine --> db
    settle -->|PENDING trades| db
    settle --> exec
    api -->|deploy token| exec
    exec -->|deploy · transfer · top-up| chain
```

<details>
<summary><b>Life of an order</b></summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as Investor
    participant UI as React SPA
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant SW as Settlement worker
    participant EVM as Anvil

    U->>UI: Buy 150 CASA at 56.99 €
    UI->>API: POST /api/me/orders (Bearer JWT)
    API->>DB: reserve cash + fee, match against the book
    API->>DB: trade PENDING, cash movements, platform requotes
    API-->>UI: order FILLED
    loop every 2 s, in trade id order
        SW->>DB: next PENDING trade
        SW->>EVM: ERC-20 transfer signed by the seller
        EVM-->>SW: receipt
        SW->>DB: CONFIRMED + tx hash
    end
    UI->>API: GET /api/me/trades
    API-->>UI: settlement confirmed
```

</details>

<details>
<summary><b>Database schema</b></summary>

<img src="docs/database-erd.png" alt="Entity-relationship diagram of the inbest database">

</details>

### Tech stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 8, React Aria Components, CSS Modules, keycloak-js, pnpm |
| **Backend** | Java 25, Spring Boot 4.1 (Web MVC, Security, Data JPA), Flyway, Web3j 6, springdoc-openapi 3, Gradle |
| **Identity** | Keycloak 26 with its own PostgreSQL, Mailpit as the development mail server |
| **Blockchain** | Solidity 0.8.28, OpenZeppelin Contracts 5.4, Foundry (Anvil and Forge) |
| **Data** | PostgreSQL 18 |
| **Tooling** | Docker Compose, oxlint |

## 🚀 Quick start

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/), JDK 25, Node.js 22+ and [pnpm](https://pnpm.io/) 10.

**1. Start the infrastructure** (PostgreSQL, Keycloak, Anvil and Mailpit):

```bash
git clone https://github.com/jrrome/inbest.git
cd inbest
docker compose up -d
```

**2. Run the backend** on `:8080`. On the first start, Flyway creates the schema and the app creates the platform's account:

```bash
cd backend
SPRING_DOCKER_COMPOSE_ENABLED=false ./gradlew bootRun
```

> [!TIP]
> Spring Boot's Docker Compose support looks for `compose.yaml` relative to the working directory. From `backend/` it isn't there, so start the containers yourself (step 1) and turn it off as above. If you run `InbestApplication` from your IDE with the repository root as the working directory, Spring Boot starts the containers for you.

**3. Run the frontend** on `:5173`:

```bash
cd frontend
pnpm install
pnpm dev
```

**4. Open [localhost:5173](http://localhost:5173)** and sign in with one of the realm's test users: `bob` is an admin and `test` a regular investor. [`docs/KEYCLOAK.md`](docs/KEYCLOAK.md) explains how to reset their passwords. Create a wallet and deposit some cash from **Mi cartera**, then trade from **Explorar**.

| Service | URL |
| --- | --- |
| Web app | http://localhost:5173 |
| REST API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| Keycloak | http://localhost:8081 (admin console credentials in `compose.yaml`) |
| Mailpit | http://localhost:8025 |
| Anvil JSON-RPC | http://localhost:8545 (chain id 31337) |

> [!WARNING]
> Anvil saves the chain to `blockchain/anvil-state.json` and loads it on start. If you delete the PostgreSQL volume, delete that file too, and the other way round: otherwise the database points to contracts that don't exist.

## 🔌 API

The backend serves its OpenAPI 3.1 contract at `/v3/api-docs` and an interactive **Swagger UI** at `/swagger-ui.html`. To call protected endpoints, paste a Keycloak access token in **Authorize**.

<img src="docs/images/swagger.png" alt="Swagger UI listing the inbest API endpoints" width="100%">

| Area | Endpoints | Access |
| --- | --- | --- |
| **Market** | `GET /api/assets` · `/api/assets/{id}` · `/book` · `/trades` · `/prices` · `GET /api/tokens/{id}` | Public |
| **Profile** | `GET /api/me` · `GET /api/users/{id}` | User |
| **Cash** | `GET /api/me/cash` · `POST /api/me/cash/deposits` · `GET /api/me/cash/transactions` | User |
| **Wallet** | `GET` / `POST /api/me/wallet` | User |
| **Trading** | `GET` / `POST /api/me/orders` · `DELETE /api/me/orders/{id}` · `GET /api/me/trades` · `GET /api/me/positions` | User |
| **Admin** | `POST /api/assets` · `PATCH /api/assets/{id}` (JSON Patch) · `POST /api/tokens` · `GET /api/users/{id}/wallet` | Admin |

- Errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) `ProblemDetail` responses with a machine-readable `code` (for example `INSUFFICIENT_CASH`).
- Versioning goes in the `API-Version` header; without it, `1.0` is used.
- Token amounts are integers in the token's smallest unit and travel as strings; prices are euros per whole token.
- Lists are paginated with `page`, `size` and `sort`.

Request and response examples are in [`docs/API.md`](docs/API.md).

## 🔐 Security notes

- **Authentication** is delegated to Keycloak. The SPA uses Authorization Code + PKCE and keeps tokens in `sessionStorage`; the API validates the JWT and reads roles from it.
- **Private routes** live under `/api/me/...`, so the user always comes from the token and can't ask for someone else's data. Admin endpoints require `ADMIN`.
- **Wallet keys** are encrypted with a per-wallet data key (AES-256-GCM, the address as associated data). That key is wrapped by a master key from `INBEST_WALLET_MASTER_KEY`, so rotating it only means re-wrapping the data keys.
- **Audit**: every write to the chain (token deploys, wallet creation, settlements and top-ups) is recorded in an append-only `event_log`.

> [!CAUTION]
> The default master key and admin private key in `application.properties` are public development values. Never use them outside your machine.

## 🗂️ Project structure

```text
inbest/
├── backend/        Spring Boot API: controllers, services, matching engine, settlement, crypto
│   └── src/main/resources/db/migration/   Flyway migrations
├── frontend/       React SPA: app shell and routes, auth, API hooks, components, features
│   └── src/features/   welcome · market · portfolio · activity
├── blockchain/     Foundry project with SimulatedToken.sol (ERC-20) and its tests
├── keycloak/       Realm export and the Spanish login theme
├── docs/           API reference, design decisions, Keycloak guide, ERD and open questions
└── compose.yaml    PostgreSQL, Keycloak and its database, Anvil and Mailpit
```

## 🧪 Development

Run these from the repository root, with the containers up:

```bash
# Frontend: lint and production build
(cd frontend && pnpm lint && pnpm build)

# Smart contract tests, inside the Anvil container (install the dependencies once)
bash blockchain/install_dependencies.sh
bash blockchain/execute_tests.sh

# Regenerate the Java wrapper after changing the contract
docker compose exec anvil forge build
(cd backend && ./gradlew generateContractWrappers)
```

In development, `/componentes` shows the component library, and the frontend's own [`README`](frontend/README.md) describes its structure and conventions.

## 🧭 Roadmap

- [x] Market, portfolio and activity screens with navigation
- [x] Platform market maker, matching engine and fixed fees
- [x] On-chain settlement in order, with ETH top-ups and an audit log
- [x] Asset creation and market corrections for admins
- [x] OpenAPI contract, Swagger UI, header versioning and HTTP caching
- [ ] Recover token deployments that are left half-done
- [ ] Decide what happens to trades whose settlement fails

Pending work and open questions are tracked in [`docs/TODO.md`](docs/TODO.md) and [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md).

## 👥 Team

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/jrrome"><img src="https://github.com/jrrome.png?size=160" width="96" alt=""><br><b>Jaime</b></a><br>
      <sub>jrrome</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/miguelsandar"><img src="https://github.com/miguelsandar.png?size=160" width="96" alt=""><br><b>Miguel Sandar</b></a><br>
      <sub>miguelsandar</sub>
    </td>
  </tr>
</table>

Built as a university project at the University of Santiago de Compostela (USC).

## 📄 License

This repository doesn't have a license yet.
