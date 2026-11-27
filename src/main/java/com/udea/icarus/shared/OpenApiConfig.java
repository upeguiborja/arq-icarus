package com.udea.icarus.shared;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI icarusOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Icarus - API de clima por ciudad")
                .version("v1")
                .description("API RESTful con HATEOAS, versionamiento por URI, paginacion y cache en Redis."));
    }
}
