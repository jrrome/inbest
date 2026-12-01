package gal.usc.etse.inbest.exception;

import lombok.Getter;

// Orden válida en forma que no se puede aceptar por el estado de la cuenta o del libro
@Getter
public class OrderRejectedException extends RuntimeException {

    public enum Reason {
        WALLET_REQUIRED,
        INSUFFICIENT_CASH,
        INSUFFICIENT_TOKENS,
        SELF_TRADE
    }

    private final Reason reason;

    public OrderRejectedException(Reason reason, String message) {
        super(message);
        this.reason = reason;
    }
}
