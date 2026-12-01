package gal.usc.etse.inbest.model.dto;

import gal.usc.etse.inbest.model.entity.Trade;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.OffsetDateTime;
import java.util.List;

// Resumen de los trades de un intervalo: primer precio, máximo, mínimo, último y cantidad total en unidades mínimas
public record PriceCandle(
    OffsetDateTime start,
    BigDecimal open,
    BigDecimal high,
    BigDecimal low,
    BigDecimal close,
    BigInteger volume
) {

    // trades no está vacía y va del más antiguo al más reciente
    public static PriceCandle from(OffsetDateTime start, List<Trade> trades) {
        BigDecimal high = trades.getFirst().getPrice();
        BigDecimal low = high;
        BigInteger volume = BigInteger.ZERO;
        for (Trade trade : trades) {
            high = high.max(trade.getPrice());
            low = low.min(trade.getPrice());
            volume = volume.add(trade.getQuantity());
        }
        return new PriceCandle(start, trades.getFirst().getPrice(), high, low, trades.getLast().getPrice(), volume);
    }
}
