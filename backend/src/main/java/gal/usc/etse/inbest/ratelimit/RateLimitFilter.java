package gal.usc.etse.inbest.ratelimit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

/*
 * Limita las peticiones a /api de cada cliente con un cubo de fichas: el usuario si trae un token válido y, si no, la
 * IP. Va detrás de Spring Security y de MdcFilter, así que el token ya está validado y el 429 lleva X-Request-Id.
 * Los cubos están en memoria: con varias instancias del backend, cada una lleva su cuenta y habría que moverlos a un
 * almacén compartido como Redis
 */
@Slf4j
@Component
@Order(10)
public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, TokenBucket> buckets = new ConcurrentHashMap<>();
    private final RateLimitProperties properties;
    private final JsonMapper jsonMapper;

    public RateLimitFilter(RateLimitProperties properties, JsonMapper jsonMapper) {
        this.properties = properties;
        this.jsonMapper = jsonMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !properties.enabled() || !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean read = "GET".equals(request.getMethod()) || "HEAD".equals(request.getMethod());
        RateLimitProperties.Limit limit = read ? properties.read() : properties.write();
        String key = (read ? "read:" : "write:") + client(request);
        long now = System.nanoTime();
        TokenBucket.Probe probe = buckets.computeIfAbsent(key, k -> new TokenBucket(limit, now)).tryConsume(now);

        response.setHeader("X-RateLimit-Limit", String.valueOf(limit.capacity()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(probe.remaining()));
        if (probe.allowed()) {
            chain.doFilter(request, response);
            return;
        }

        log.warn("Rate limit exceeded by {} on {} {}", key, request.getMethod(), request.getRequestURI());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                "Too many requests, try again in " + probe.retryAfterSeconds() + " s");
        problem.setInstance(URI.create(request.getRequestURI()));
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(probe.retryAfterSeconds()));
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        jsonMapper.writeValue(response.getOutputStream(), problem);
    }

    // El sub del token identifica al usuario aunque cambie de IP; sin token solo queda la IP
    private static String client(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken jwt) {
            return "user:" + jwt.getName();
        }
        return "ip:" + request.getRemoteAddr();
    }

    // Los cubos llenos no limitan nada: se quitan para que el mapa no crezca con cada cliente que pasa
    @Scheduled(fixedDelay = 5, timeUnit = TimeUnit.MINUTES)
    void evictFullBuckets() {
        long now = System.nanoTime();
        buckets.values().removeIf(bucket -> bucket.isFull(now));
    }
}
