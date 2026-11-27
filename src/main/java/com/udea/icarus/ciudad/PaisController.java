package com.udea.icarus.ciudad;

import com.udea.icarus.shared.Paginacion;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.PagedModel;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/api/v1/paises")
@Tag(name = "Paises v1")
public class PaisController {

    private static final int TAMANO_POR_DEFECTO_CIUDADES = 20;

    private final CiudadService servicio;

    public PaisController(CiudadService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    @Operation(summary = "Lista paginada de los paises del catalogo",
            description = "Ordenados por nombre. Cada pais enlaza a sus ciudades (rel=ciudades). "
                    + "Devuelve 200 con enlaces de paginacion; 400 si la paginacion no es valida.")
    public PagedModel<EntityModel<PaisResponse>> listar(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Paginacion.validar(page, size, CiudadController.TAMANO_MAXIMO);
        PaginaCatalogo<PaisResponse> pagina = servicio.listarPaises(page, size);

        return Paginacion.pagina(pagina.contenido().stream().map(this::aModelo).toList(),
                page, size, pagina.total(),
                (numero, rel) -> linkTo(methodOn(PaisController.class).listar(numero, size)).withRel(rel));
    }

    private EntityModel<PaisResponse> aModelo(PaisResponse pais) {
        return EntityModel.of(pais, linkTo(methodOn(CiudadController.class)
                .listar(pais.nombre(), 0, TAMANO_POR_DEFECTO_CIUDADES)).withRel("ciudades"));
    }
}
