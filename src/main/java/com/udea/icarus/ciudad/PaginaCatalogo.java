package com.udea.icarus.ciudad;

import java.io.Serializable;
import java.util.List;

/** Pagina de un listado del catalogo. Es lo que se guarda en Redis (Serializable), como ClimaPagina. */
public record PaginaCatalogo<T extends Serializable>(List<T> contenido, int page, int size, long total)
        implements Serializable {

    public long totalPaginas() {
        return total == 0 ? 0 : (total + size - 1) / size;
    }
}
