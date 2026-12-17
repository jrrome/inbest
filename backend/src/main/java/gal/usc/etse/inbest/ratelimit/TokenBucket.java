package gal.usc.etse.inbest.ratelimit;

import java.util.concurrent.TimeUnit;

/*
 * Cubo de fichas: empieza lleno, cada petición gasta una y se van reponiendo a ritmo constante hasta la capacidad.
 * Admite ráfagas cortas y limita el ritmo sostenido. Las fichas se reponen al consultarlo, sin ningún hilo aparte
 */
final class TokenBucket {

    private final double capacity;
    private final double refillPerNano;
    private double tokens;
    private long refilledAt;

    record Probe(boolean allowed, long remaining, long retryAfterSeconds) {
    }

    TokenBucket(RateLimitProperties.Limit limit, long now) {
        this.capacity = limit.capacity();
        this.refillPerNano = limit.perMinute() / (double) TimeUnit.MINUTES.toNanos(1);
        this.tokens = capacity;
        this.refilledAt = now;
    }

    synchronized Probe tryConsume(long now) {
        refill(now);
        if (tokens >= 1) {
            tokens -= 1;
            return new Probe(true, (long) tokens, 0);
        }
        long waitNanos = (long) Math.ceil((1 - tokens) / refillPerNano);
        return new Probe(false, 0, Math.max(1, TimeUnit.NANOSECONDS.toSeconds(waitNanos + 999_999_999)));
    }

    // Un cubo lleno es igual que uno nuevo, así que se puede descartar
    synchronized boolean isFull(long now) {
        refill(now);
        return tokens >= capacity;
    }

    private void refill(long now) {
        tokens = Math.min(capacity, tokens + (now - refilledAt) * refillPerNano);
        refilledAt = now;
    }
}
