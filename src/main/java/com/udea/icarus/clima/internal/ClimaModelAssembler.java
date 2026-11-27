package com.udea.icarus.clima.internal;

import com.udea.icarus.ciudad.CiudadController;
import com.udea.icarus.clima.ClimaController;
import com.udea.icarus.clima.ClimaResponse;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.RepresentationModelAssembler;
import org.springframework.stereotype.Component;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

/** Agrega los enlaces HATEOAS a cada registro de clima: self y ciudad. */
@Component
public class ClimaModelAssembler implements RepresentationModelAssembler<ClimaResponse, EntityModel<ClimaResponse>> {

    @Override
    public EntityModel<ClimaResponse> toModel(ClimaResponse clima) {
        return EntityModel.of(clima,
                linkTo(methodOn(ClimaController.class).obtener(clima.id())).withSelfRel(),
                linkTo(methodOn(CiudadController.class).obtener(clima.ciudadId())).withRel("ciudad"));
    }
}
