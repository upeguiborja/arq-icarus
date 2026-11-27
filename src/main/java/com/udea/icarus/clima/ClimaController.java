package com.udea.icarus.clima;

import com.udea.icarus.ciudad.CiudadController;
import com.udea.icarus.clima.internal.ClimaModelAssembler;
import com.udea.icarus.shared.SolicitudInvalidaException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.IanaLinkRelations;
import org.springframework.hateoas.Link;
import org.springframework.hateoas.LinkRelation;
import org.springframework.hateoas.PagedModel;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/api/v1/clima")
@Tag(name = "Clima v1")
public class ClimaController {

    private static final int TAMANO_MAXIMO = 100;

    private final ClimaService servicio;
    private final ClimaModelAssembler ensamblador;

    public ClimaController(ClimaService servicio, ClimaModelAssembler ensamblador) {
        this.servicio = servicio;
        this.ensamblador = ensamblador;
    }

    @GetMapping
    @Operation(summary = "Consulta paginada del clima de una ciudad",
            description = "Devuelve 200 con enlaces self, first, prev, next, last y ciudad; 400 si faltan parametros; 404 si la ciudad no existe.")
    public PagedModel<EntityModel<ClimaResponse>> consultar(
            @RequestParam String pais,
            @RequestParam String ciudad,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (pais.isBlank() || ciudad.isBlank()) {
            throw new SolicitudInvalidaException("Los parametros 'pais' y 'ciudad' son obligatorios");
        }
        if (page < 0) {
            throw new SolicitudInvalidaException("'page' no puede ser negativo");
        }
        if (size < 1 || size > TAMANO_MAXIMO) {
            throw new SolicitudInvalidaException("'size' debe estar entre 1 y " + TAMANO_MAXIMO);
        }

        ClimaPagina pagina = servicio.consultar(pais, ciudad, page, size);
        List<EntityModel<ClimaResponse>> items = pagina.contenido().stream().map(ensamblador::toModel).toList();

        long totalPaginas = pagina.totalPaginas();
        PagedModel<EntityModel<ClimaResponse>> modelo = PagedModel.of(items,
                new PagedModel.PageMetadata(size, page, pagina.total(), totalPaginas));

        long ultima = Math.max(totalPaginas - 1, 0);
        modelo.add(enlace(IanaLinkRelations.SELF, pais, ciudad, page, size));
        modelo.add(enlace(IanaLinkRelations.FIRST, pais, ciudad, 0, size));
        if (page > 0) {
            modelo.add(enlace(IanaLinkRelations.PREV, pais, ciudad, Math.min(page - 1, ultima), size));
        }
        if (page + 1 < totalPaginas) {
            modelo.add(enlace(IanaLinkRelations.NEXT, pais, ciudad, page + 1, size));
        }
        modelo.add(enlace(IanaLinkRelations.LAST, pais, ciudad, ultima, size));
        modelo.add(linkTo(methodOn(CiudadController.class).obtener(pagina.ciudad().id())).withRel("ciudad"));
        return modelo;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulta un registro de clima por id")
    public EntityModel<ClimaResponse> obtener(@PathVariable Long id) {
        return ensamblador.toModel(servicio.obtener(id));
    }

    @PostMapping
    @Operation(summary = "Registra el clima de una ciudad",
            description = "Devuelve 201 con cabecera Location; 400 si la validacion falla. Crea la ciudad si no existe.")
    public ResponseEntity<EntityModel<ClimaResponse>> registrar(@Valid @RequestBody ClimaRequest solicitud) {
        EntityModel<ClimaResponse> modelo = ensamblador.toModel(servicio.registrar(solicitud));
        return ResponseEntity.created(modelo.getRequiredLink(IanaLinkRelations.SELF).toUri()).body(modelo);
    }

    private Link enlace(LinkRelation relacion, String pais, String ciudad, long page, int size) {
        return linkTo(methodOn(ClimaController.class).consultar(pais, ciudad, (int) page, size)).withRel(relacion);
    }
}
