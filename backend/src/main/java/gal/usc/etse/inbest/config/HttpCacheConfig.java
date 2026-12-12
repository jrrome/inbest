package gal.usc.etse.inbest.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

import java.io.IOException;

@Configuration
public class HttpCacheConfig {

    /*
     * El frontend consulta el mercado continuamente. Con el ETag, si la respuesta no ha cambiado se devuelve un 304
     * sin cuerpo. Spring Security pone no-store por defecto y entonces el navegador no guarda nada que revalidar, así
     * que aquí se pide no-cache: guardar la respuesta, pero preguntar siempre antes de usarla
     */
    @Bean
    public FilterRegistrationBean<ShallowEtagHeaderFilter> marketEtagFilter() {
        ShallowEtagHeaderFilter filter = new ShallowEtagHeaderFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                            FilterChain chain) throws ServletException, IOException {
                if ("GET".equals(request.getMethod())) {
                    response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-cache");
                }
                super.doFilterInternal(request, response, chain);
            }
        };
        FilterRegistrationBean<ShallowEtagHeaderFilter> registration = new FilterRegistrationBean<>(filter);
        registration.addUrlPatterns("/api/assets/*");
        return registration;
    }
}
