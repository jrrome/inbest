package gal.usc.etse.inbest.model.dto;

import gal.usc.etse.inbest.model.entity.OrderSide;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.math.BigInteger;

// quantity va en unidades mínimas del token y price en euros por token entero, como en el resto de la API
public record CreateOrderRequest(
        @NotNull Long assetId,
        @NotNull OrderSide side,
        @NotNull @Positive @Digits(integer = 78, fraction = 0) BigInteger quantity,
        @NotNull @Positive @Digits(integer = 12, fraction = 8) BigDecimal price
) {
}
