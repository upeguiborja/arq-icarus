package com.udea.icarus.ciudad;

import com.udea.icarus.shared.Paginacion;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.PagedModel;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/api/v1/ciudades")
@Tag(name = "Ciudades v1")
public class CiudadController {

    static final int TAMANO_MAXIMO = 100;

    private final CiudadService servicio;

    public CiudadController(CiudadService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    @Operation(summary = "Lista paginada del catalogo de ciudades, opcionalmente de un pais",
            description = "Ordenadas por nombre. Devuelve 200 con enlaces self, first, prev, next y last; "
                    + "400 si la paginacion no es valida; 404 si el pais no esta en el catalogo.")
    public PagedModel<EntityModel<CiudadResponse>> listar(
            @RequestParam(required = false) String pais,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Paginacion.validar(page, size, TAMANO_MAXIMO);
        String filtro = pais == null || pais.isBlank() ? null : pais;
        PaginaCatalogo<CiudadResponse> pagina = servicio.listarCiudades(filtro, page, size);

        return Paginacion.pagina(pagina.contenido().stream().map(this::aModelo).toList(),
                page, size, pagina.total(),
                (numero, rel) -> linkTo(methodOn(CiudadController.class).listar(filtro, numero, size)).withRel(rel));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulta una ciudad por id")
    public EntityModel<CiudadResponse> obtener(@PathVariable Long id) {
        return aModelo(servicio.obtener(id));
    }

    private EntityModel<CiudadResponse> aModelo(CiudadResponse ciudad) {
        return EntityModel.of(ciudad, linkTo(methodOn(CiudadController.class).obtener(ciudad.id())).withSelfRel());
    }
}
