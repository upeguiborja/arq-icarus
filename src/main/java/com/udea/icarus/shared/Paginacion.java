package com.udea.icarus.shared;

import org.springframework.hateoas.IanaLinkRelations;
import org.springframework.hateoas.Link;
import org.springframework.hateoas.LinkRelation;
import org.springframework.hateoas.PagedModel;

import java.util.List;
import java.util.function.BiFunction;

/** Validacion de parametros de paginacion y enlaces HATEOAS self/first/prev/next/last de un PagedModel. */
public final class Paginacion {

    private Paginacion() {
    }

    public static void validar(int page, int size, int tamanoMaximo) {
        if (page < 0) {
            throw new SolicitudInvalidaException("'page' no puede ser negativo");
        }
        if (size < 1 || size > tamanoMaximo) {
            throw new SolicitudInvalidaException("'size' debe estar entre 1 y " + tamanoMaximo);
        }
    }

    /**
     * Arma la pagina con sus enlaces de navegacion.
     *
     * @param enlace construye el enlace a una pagina (numero de pagina, relacion)
     */
    public static <T> PagedModel<T> pagina(List<T> items, int page, int size, long total,
                                           BiFunction<Integer, LinkRelation, Link> enlace) {
        long totalPaginas = total == 0 ? 0 : (total + size - 1) / size;
        PagedModel<T> modelo = PagedModel.of(items, new PagedModel.PageMetadata(size, page, total, totalPaginas));
        int ultima = (int) Math.max(totalPaginas - 1, 0);
        modelo.add(enlace.apply(page, IanaLinkRelations.SELF));
        modelo.add(enlace.apply(0, IanaLinkRelations.FIRST));
        if (page > 0) {
            modelo.add(enlace.apply(Math.min(page - 1, ultima), IanaLinkRelations.PREV));
        }
        if (page + 1 < totalPaginas) {
            modelo.add(enlace.apply(page + 1, IanaLinkRelations.NEXT));
        }
        modelo.add(enlace.apply(ultima, IanaLinkRelations.LAST));
        return modelo;
    }
}
