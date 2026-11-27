package com.udea.icarus.clima;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/**
 * Cuerpo del POST /api/v1/clima. Pais y ciudad deben existir en el catalogo (ADR003); si no, se responde 422.
 */
public record ClimaRequest(
        @NotBlank(message = "El pais es obligatorio")
        @Size(max = 120, message = "El pais no puede superar 120 caracteres")
        String pais,

        @NotBlank(message = "La ciudad es obligatoria")
        @Size(max = 120, message = "La ciudad no puede superar 120 caracteres")
        String ciudad,

        /** Si no se envia, se usa el momento actual. Formato ISO-8601, por ejemplo 2026-11-27T14:30:00Z. */
        Instant fechaObservacion,

        @NotNull(message = "La temperatura es obligatoria")
        @DecimalMin(value = "-90.0", message = "La temperatura minima es -90 C")
        @DecimalMax(value = "60.0", message = "La temperatura maxima es 60 C")
        Double temperatura,

        @DecimalMin(value = "-100.0", message = "La sensacion termica minima es -100 C")
        @DecimalMax(value = "80.0", message = "La sensacion termica maxima es 80 C")
        Double sensacionTermica,

        @NotNull(message = "La humedad es obligatoria")
        @Min(value = 0, message = "La humedad minima es 0")
        @Max(value = 100, message = "La humedad maxima es 100")
        Integer humedad,

        @DecimalMin(value = "300.0", message = "La presion minima es 300 hPa")
        @DecimalMax(value = "1100.0", message = "La presion maxima es 1100 hPa")
        Double presion,

        @PositiveOrZero(message = "La velocidad del viento no puede ser negativa")
        Double velocidadViento,

        @Min(value = 0, message = "La direccion del viento minima es 0")
        @Max(value = 360, message = "La direccion del viento maxima es 360")
        Integer direccionViento,

        @PositiveOrZero(message = "La precipitacion no puede ser negativa")
        Double precipitacion,

        @NotNull(message = "La condicion es obligatoria (DESPEJADO, NUBLADO, LLUVIA, TORMENTA, NIEVE, NIEBLA)")
        Condicion condicion,

        @Size(max = 255, message = "La descripcion no puede superar 255 caracteres")
        String descripcion) {
}
