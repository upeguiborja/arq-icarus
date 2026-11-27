package com.udea.icarus.clima;

import com.udea.icarus.ciudad.CiudadResponse;

import java.io.Serializable;
import java.util.List;

/** Resultado de una consulta paginada. Es lo que se guarda en Redis (Serializable). */
public record ClimaPagina(CiudadResponse ciudad, List<ClimaResponse> contenido, int page, int size, long total)
        implements Serializable {

    public long totalPaginas() {
        return total == 0 ? 0 : (total + size - 1) / size;
    }
}
