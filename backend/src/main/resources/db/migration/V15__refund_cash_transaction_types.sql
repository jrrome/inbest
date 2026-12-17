-- Van en su propia migración porque los valores nuevos no se pueden usar hasta que se hace commit
ALTER TYPE cash_transaction_type ADD VALUE 'REFUND';
ALTER TYPE cash_transaction_type ADD VALUE 'REVERSAL';
