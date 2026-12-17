-- Hasta qué bloque se han leído los eventos Transfer de los tokens de cada cadena
CREATE TABLE chain_sync_state (
    chain_id BIGINT NOT NULL,
    last_block BIGINT NOT NULL,

    CONSTRAINT pk_chain_sync_state PRIMARY KEY (chain_id),
    CONSTRAINT ck_chain_sync_state_last_block CHECK (last_block >= -1)
);

CREATE TYPE transfer_direction AS ENUM ('IN', 'OUT');

-- Movimientos de tokens entre una wallet nuestra y una dirección de fuera, que no pasan por el emparejamiento
CREATE TABLE external_transfers (
    id BIGINT GENERATED ALWAYS AS IDENTITY,
    chain_id BIGINT NOT NULL,
    tx_hash VARCHAR(66) NOT NULL,
    log_index INTEGER NOT NULL,
    block_number BIGINT NOT NULL,
    token_id BIGINT NOT NULL,
    wallet_id BIGINT NOT NULL,
    direction transfer_direction NOT NULL,
    counterparty VARCHAR(42) NOT NULL,
    quantity NUMERIC(78, 0) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_external_transfers PRIMARY KEY (id),
    CONSTRAINT fk_external_transfers_token FOREIGN KEY (token_id) REFERENCES tokens(id),
    CONSTRAINT fk_external_transfers_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id),
    -- Un evento se identifica por su transacción y su posición dentro de ella
    CONSTRAINT uq_external_transfers_log UNIQUE (chain_id, tx_hash, log_index),
    CONSTRAINT ck_external_transfers_tx_hash CHECK (tx_hash ~ '^0x[0-9a-f]{64}$'),
    CONSTRAINT ck_external_transfers_counterparty CHECK (counterparty ~ '^0x[0-9a-f]{40}$'),
    CONSTRAINT ck_external_transfers_quantity CHECK (quantity > 0)
);

CREATE INDEX ix_external_transfers_wallet ON external_transfers (wallet_id, created_at);
