package com.udea.icarus.clima;

import java.io.Serializable;
import java.time.Instant;

public record ClimaResponse(
        Long id,
        Long ciudadId,
        Instant fechaObservacion,
        Double temperatura,
        Double sensacionTermica,
        Integer humedad,
        Double presion,
        Double velocidadViento,
        Integer direccionViento,
        Double precipitacion,
        Condicion condicion,
        String descripcion) implements Serializable {
}
