package gal.usc.etse.inbest.model.dto;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

// Duración de cada vela del histórico de precios
public enum PriceInterval {
    MINUTE(Duration.ofMinutes(1)),
    FIVE_MINUTES(Duration.ofMinutes(5)),
    HOUR(Duration.ofHours(1)),
    DAY(Duration.ofDays(1));

    private final Duration duration;

    PriceInterval(Duration duration) {
        this.duration = duration;
    }

    public Duration duration() {
        return duration;
    }

    // Inicio del intervalo al que pertenece la fecha, en UTC. Con HOUR, las 10:37 pertenecen a las 10:00
    public OffsetDateTime startOf(OffsetDateTime date) {
        long seconds = date.toEpochSecond();
        long start = seconds - Math.floorMod(seconds, duration.toSeconds());
        return OffsetDateTime.ofInstant(Instant.ofEpochSecond(start), ZoneOffset.UTC);
    }
}
