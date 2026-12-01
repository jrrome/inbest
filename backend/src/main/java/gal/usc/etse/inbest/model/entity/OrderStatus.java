package gal.usc.etse.inbest.model.entity;

import java.util.EnumSet;
import java.util.Set;

// Transiciones válidas: PENDING -> PARTIALLY_FILLED -> FILLED, y PENDING o PARTIALLY_FILLED -> CANCELLED.
// FILLED y CANCELLED son estados finales
public enum OrderStatus {
    PENDING,
    PARTIALLY_FILLED,
    FILLED,
    CANCELLED;

    public static final Set<OrderStatus> OPEN = EnumSet.of(PENDING, PARTIALLY_FILLED);

    public boolean isOpen() {
        return this == PENDING || this == PARTIALLY_FILLED;
    }
}
