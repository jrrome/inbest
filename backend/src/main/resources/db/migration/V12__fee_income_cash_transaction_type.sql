-- Va en su propia migración porque el valor nuevo no se puede usar hasta que se hace commit
ALTER TYPE cash_transaction_type ADD VALUE 'FEE_INCOME';
