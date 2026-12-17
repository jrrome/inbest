-- Lo que llega por un trade queda pendiente hasta que su transferencia se confirma: no se puede vender ni gastar,
-- así que si la transferencia se revierte siempre se puede devolver
ALTER TABLE positions
    ADD COLUMN pending_quantity NUMERIC(78, 0) NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_positions_pending_quantity CHECK (pending_quantity >= 0);

ALTER TABLE cash_accounts
    ADD COLUMN pending_cash NUMERIC(20, 8) NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_cash_accounts_pending_cash CHECK (pending_cash >= 0);

-- REFUND devuelve a una cuenta lo que pagó en un trade revertido y REVERSAL le quita lo que cobró
ALTER TABLE cash_transactions
    DROP CONSTRAINT ck_cash_transactions_trade_type,
    ADD CONSTRAINT ck_cash_transactions_trade_type
        CHECK (
            (type IN ('BUY', 'SELL', 'FEE_INCOME', 'REFUND', 'REVERSAL') AND trade_id IS NOT NULL)
            OR (type IN ('DEPOSIT', 'WITHDRAWAL') AND trade_id IS NULL)
            OR type = 'FEE'
        );

-- Los trades que aún no se han liquidado al migrar ya abonaron sus tokens y euros como disponibles: pasan a pendiente
UPDATE positions p
SET pending_quantity = unsettled.quantity,
    available_quantity = p.available_quantity - unsettled.quantity
FROM (SELECT o.wallet_id, o.asset_id, SUM(t.quantity) AS quantity
      FROM trades t
      JOIN orders o ON o.id = t.buy_order_id
      WHERE t.settlement_status IN ('PENDING', 'SUBMITTED')
      GROUP BY o.wallet_id, o.asset_id) unsettled
WHERE p.wallet_id = unsettled.wallet_id AND p.asset_id = unsettled.asset_id;

-- Lo cobrado es la venta menos su comisión, más las comisiones que ingresa la plataforma
UPDATE cash_accounts c
SET pending_cash = unsettled.amount,
    available_cash = c.available_cash - unsettled.amount
FROM (SELECT ct.cash_account_id, SUM(CASE WHEN ct.type = 'FEE' THEN -ct.amount ELSE ct.amount END) AS amount
      FROM cash_transactions ct
      JOIN trades t ON t.id = ct.trade_id
      JOIN orders so ON so.id = t.sell_order_id
      JOIN cash_accounts ca ON ca.id = ct.cash_account_id
      WHERE t.settlement_status IN ('PENDING', 'SUBMITTED')
        AND (ct.type IN ('SELL', 'FEE_INCOME') OR (ct.type = 'FEE' AND ca.user_id = so.user_id))
      GROUP BY ct.cash_account_id) unsettled
WHERE c.id = unsettled.cash_account_id;
