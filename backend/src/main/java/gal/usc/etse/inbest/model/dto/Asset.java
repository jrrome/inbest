package gal.usc.etse.inbest.model.dto;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.OffsetDateTime;

// price es el precio de referencia. bestBid, bestAsk y lastTradePrice son null si no hay órdenes o trades
public record Asset(
    Long id,
    Long tokenId,
    String symbol,
    String name,
    BigDecimal price,
    BigDecimal bestBid,
    BigDecimal bestAsk,
    BigDecimal lastTradePrice,
    BigInteger initialSupply,
    BigDecimal spread,
    BigDecimal priceImpact,
    BigInteger maxQuoteSize,
    OffsetDateTime createdAt
) {

    public static Asset from(gal.usc.etse.inbest.model.entity.Asset asset, BigDecimal bestBid,
                             BigDecimal bestAsk, BigDecimal lastTradePrice) {
        var token = asset.getToken();
        return new Asset(
            asset.getId(),
            token.getId(),
            token.getSymbol(),
            token.getName(),
            asset.getPrice(),
            bestBid,
            bestAsk,
            lastTradePrice,
            asset.getInitialSupply(),
            asset.getSpread(),
            asset.getPriceImpact(),
            asset.getMaxQuoteSize(),
            asset.getCreatedAt()
        );
    }
}
