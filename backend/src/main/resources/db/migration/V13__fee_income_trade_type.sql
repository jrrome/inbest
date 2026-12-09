-- Lo que la plataforma cobra en comisiones y recargas de ETH va ligado al trade que lo origina
ALTER TABLE cash_transactions
    DROP CONSTRAINT ck_cash_transactions_trade_type,
    ADD CONSTRAINT ck_cash_transactions_trade_type
        CHECK (
            (type IN ('BUY', 'SELL', 'FEE_INCOME') AND trade_id IS NOT NULL)
            OR (type IN ('DEPOSIT', 'WITHDRAWAL') AND trade_id IS NULL)
            OR type = 'FEE'
        );
