package gal.usc.etse.inbest.model.dto;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.OffsetDateTime;

// Trade visto por cualquiera: sin las órdenes ni nada que identifique al comprador o al vendedor
public record MarketTrade(
    Long id,
    BigDecimal price,
    BigInteger quantity,
    OffsetDateTime executedAt
) {

    public static MarketTrade from(gal.usc.etse.inbest.model.entity.Trade trade) {
        return new MarketTrade(
            trade.getId(),
            trade.getPrice(),
            trade.getQuantity(),
            trade.getExecutedAt()
        );
    }
}
