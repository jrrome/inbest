package gal.usc.etse.inbest.model.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

// initialSupply y maxQuoteSize van en tokens, price en euros por token, y spread y priceImpact como fracción
public record CreateAssetRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 20) String symbol,
        String description,
        @NotNull @Positive @Digits(integer = 40, fraction = 18) BigDecimal initialSupply,
        @NotNull @Positive @Digits(integer = 12, fraction = 8) BigDecimal price,
        @NotNull @Positive @DecimalMax(value = "1", inclusive = false) @Digits(integer = 1, fraction = 4) BigDecimal spread,
        @NotNull @PositiveOrZero @Digits(integer = 2, fraction = 4) BigDecimal priceImpact,
        @NotNull @Positive @Digits(integer = 40, fraction = 18) BigDecimal maxQuoteSize
) {
}
