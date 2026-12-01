package gal.usc.etse.inbest.config;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.module.SimpleModule;
import tools.jackson.databind.ser.std.ToStringSerializer;

import java.math.BigInteger;

@Configuration
public class JacksonConfig {

    // JavaScript pierde precisión con los enteros mayores que 2^53 y las cantidades de tokens, en unidades mínimas,
    // son mucho mayores. Por eso todos los BigInteger de la API salen como cadena
    @Bean
    JsonMapperBuilderCustomizer bigIntegerAsString() {
        return builder -> builder.addModule(
                new SimpleModule("big-integer-as-string").addSerializer(BigInteger.class, ToStringSerializer.instance));
    }
}
