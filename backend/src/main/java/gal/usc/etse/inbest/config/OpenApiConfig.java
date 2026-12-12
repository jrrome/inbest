package gal.usc.etse.inbest.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.Jwt;

import java.math.BigInteger;

@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearer";

    // Los BigInteger salen como cadena (JacksonConfig), así que el esquema tiene que decir lo mismo. El Jwt de los
    // controladores sale del token, no de la petición, y no se documenta como parámetro
    static {
        SpringDocUtils.getConfig()
                .replaceWithSchema(BigInteger.class,
                        new StringSchema().pattern("^[0-9]+$").example("1000000000000000000"))
                .addRequestWrapperToIgnore(Jwt.class);
    }

    // Swagger UI pide un access token de Keycloak y lo envía en Authorization en todas las peticiones
    @Bean
    public OpenAPI inbestOpenApi() {
        return new OpenAPI()
                .info(new Info().title("inbest API").version("1.0"))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
