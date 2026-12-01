package gal.usc.etse.inbest.model.dto;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.List;

// Libro agrupado por precio, sin decir de quién es cada orden. El mejor precio de cada lado va primero
public record OrderBook(
    Long assetId,
    List<Level> bids,
    List<Level> asks
) {

    // quantity es lo que queda por ejecutar a ese precio, en unidades mínimas
    public record Level(BigDecimal price, BigInteger quantity) {
    }
}
