package gal.usc.etse.inbest.ratelimit;

import org.springframework.boot.context.properties.ConfigurationProperties;

/// Límites de peticiones por cliente. Las lecturas (GET y HEAD) y las escrituras tienen cubos distintos: capacity es
/// la ráfaga que se admite de golpe y perMinute el ritmo al que se recupera
@ConfigurationProperties("inbest.rate-limit")
public record RateLimitProperties(boolean enabled, Limit read, Limit write) {

    public record Limit(int capacity, int perMinute) {
    }
}
