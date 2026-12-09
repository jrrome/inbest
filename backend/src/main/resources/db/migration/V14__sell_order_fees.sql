-- Las ventas de los usuarios también pagan una comisión por orden, así que fee_charged ya no es solo de las compras
ALTER TABLE orders DROP CONSTRAINT ck_orders_sell_fee_charged;
