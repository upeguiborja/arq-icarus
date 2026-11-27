package com.udea.icarus;

import com.udea.icarus.ciudad.internal.CiudadRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.repository.CrudRepository;
import org.springframework.hateoas.MediaTypes;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Arrays;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Endpoints de solo lectura del catalogo de paises y ciudades (ADR003). Usa los datos de catalogo-test.sql. */
@SpringBootTest
@ActiveProfiles("test")
class CatalogoApiTest {

    @Autowired
    WebApplicationContext contexto;

    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).build();
    }

    @Test
    void listaLosPaisesOrdenadosConSuNumeroDeCiudadesYEnlaceACiudades() throws Exception {
        mvc.perform(get("/api/v1/paises").accept(MediaTypes.HAL_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.paisResponseList[*].nombre")
                        .value(contains("Chile", "Colombia", "Ecuador", "Mexico", "Peru")))
                .andExpect(jsonPath("$._embedded.paisResponseList[1].codigoPais").value("CO"))
                .andExpect(jsonPath("$._embedded.paisResponseList[1].ciudades").value(5))
                .andExpect(jsonPath("$._embedded.paisResponseList[1]._links.ciudades.href")
                        .value(containsString("/api/v1/ciudades?pais=Colombia")))
                .andExpect(jsonPath("$.page.totalElements").value(5))
                .andExpect(jsonPath("$._links.self.href").exists());
    }

    @Test
    void paginaLosPaisesConEnlacesDeNavegacion() throws Exception {
        mvc.perform(get("/api/v1/paises").param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.paisResponseList", hasSize(2)))
                .andExpect(jsonPath("$.page.totalPages").value(3))
                .andExpect(jsonPath("$._links.prev.href").exists())
                .andExpect(jsonPath("$._links.next.href").value(containsString("page=2")))
                .andExpect(jsonPath("$._links.last.href").value(containsString("page=2")));
    }

    @Test
    void listaLasCiudadesDeUnPaisOrdenadasPorNombreSinDistinguirMayusculas() throws Exception {
        mvc.perform(get("/api/v1/ciudades").param("pais", "colombia").accept(MediaTypes.HAL_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.ciudadResponseList[*].nombre")
                        .value(contains("Armenia", "Bogotá", "Cali", "Medellín", "Pereira")))
                .andExpect(jsonPath("$._embedded.ciudadResponseList[0]._links.self.href")
                        .value(containsString("/api/v1/ciudades/5")))
                .andExpect(jsonPath("$.page.totalElements").value(5))
                .andExpect(jsonPath("$._links.next").doesNotExist());
    }

    @Test
    void paginaLasCiudadesYConservaElFiltroDePaisEnLosEnlaces() throws Exception {
        mvc.perform(get("/api/v1/ciudades").param("pais", "Colombia").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.ciudadResponseList", hasSize(2)))
                .andExpect(jsonPath("$.page.totalPages").value(3))
                .andExpect(jsonPath("$._links.next.href").value(containsString("pais=Colombia")))
                .andExpect(jsonPath("$._links.next.href").value(containsString("page=1")));
    }

    @Test
    void sinFiltroListaTodasLasCiudades() throws Exception {
        mvc.perform(get("/api/v1/ciudades").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(9));
    }

    @Test
    void paisFueraDelCatalogoDevuelve404() throws Exception {
        mvc.perform(get("/api/v1/ciudades").param("pais", "Narnia"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(containsString("Narnia")));
    }

    @Test
    void paginacionInvalidaDevuelve400() throws Exception {
        mvc.perform(get("/api/v1/ciudades").param("size", "101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/paises").param("page", "-1")).andExpect(status().isBadRequest());
    }

    @Test
    void elRepositorioDeCiudadesNoPuedeEscribir() {
        assertFalse(CrudRepository.class.isAssignableFrom(CiudadRepository.class));
        assertFalse(Arrays.stream(CiudadRepository.class.getMethods())
                .anyMatch(m -> m.getName().startsWith("save") || m.getName().startsWith("delete")));
    }
}
