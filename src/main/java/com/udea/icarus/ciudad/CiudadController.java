package com.udea.icarus.ciudad;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.hateoas.EntityModel;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/api/v1/ciudades")
@Tag(name = "Ciudades v1")
public class CiudadController {

    private final CiudadService servicio;

    public CiudadController(CiudadService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulta una ciudad por id")
    public EntityModel<CiudadResponse> obtener(@PathVariable Long id) {
        return EntityModel.of(servicio.obtener(id),
                linkTo(methodOn(CiudadController.class).obtener(id)).withSelfRel());
    }
}
