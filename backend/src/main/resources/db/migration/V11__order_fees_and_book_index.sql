-- Las comisiones de compra a la plataforma van ligadas a un trade; las recargas de ETH pueden no estarlo
ALTER TABLE cash_transactions
    DROP CONSTRAINT ck_cash_transactions_trade_type,
    ADD CONSTRAINT ck_cash_transactions_trade_type
        CHECK (
            (type IN ('BUY', 'SELL') AND trade_id IS NOT NULL)
            OR (type IN ('DEPOSIT', 'WITHDRAWAL') AND trade_id IS NULL)
            OR type = 'FEE'
        );

-- La comisión se cobra una vez por orden, en su primer trade contra la plataforma
ALTER TABLE orders
    ADD COLUMN fee_charged BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT ck_orders_sell_fee_charged CHECK (side = 'BUY' OR NOT fee_charged);

-- Libro de órdenes: solo las abiertas, por precio y antigüedad
CREATE INDEX ix_orders_book ON orders (asset_id, side, price, created_at)
    WHERE status IN ('PENDING', 'PARTIALLY_FILLED');
