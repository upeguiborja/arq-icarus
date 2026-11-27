package com.udea.icarus;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/** Falla si un modulo usa clases internas de otro o si hay dependencias circulares entre modulos. */
class ModularidadTest {

    @Test
    void lasFronterasEntreModulosSeRespetan() {
        ApplicationModules.of(IcarusApplication.class).verify();
    }
}
