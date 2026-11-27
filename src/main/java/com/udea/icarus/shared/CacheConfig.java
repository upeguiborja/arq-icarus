package com.udea.icarus.shared;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;

/**
 * Activa Spring Cache. El tipo de cache (Redis) y el TTL de 5 minutos se definen en application.properties
 * (spring.cache.type y spring.cache.redis.time-to-live).
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CLIMA_PAGINADO = "climaPaginado";
    /** Catalogo de solo lectura (ADR003): solo cambia con una migracion, el TTL basta como expiracion. */
    public static final String CATALOGO_PAISES = "catalogoPaises";
    public static final String CATALOGO_CIUDADES = "catalogoCiudades";
}
