package com.udea.icarus;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.hateoas.MediaTypes;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class ClimaApiTest {

    @Autowired
    WebApplicationContext contexto;

    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).build();
    }

    private String cuerpo(String pais, String ciudad, double temperatura) {
        return """
                {"pais":"%s","ciudad":"%s",
                 "temperatura":%s,"sensacionTermica":%s,"humedad":70,"presion":1012.5,
                 "velocidadViento":8.0,"direccionViento":180,"precipitacion":0.0,
                 "condicion":"NUBLADO","descripcion":"prueba"}
                """.formatted(pais, ciudad, temperatura, temperatura + 1);
    }

    private String registrar(String pais, String ciudad, double temperatura) throws Exception {
        return mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo(pais, ciudad, temperatura)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getHeader("Location");
    }

    @Test
    void postCreaElRegistroYDevuelve201ConLocationYEnlaces() throws Exception {
        mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("Colombia", "Cali", 27.5)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/v1/clima/")))
                .andExpect(jsonPath("$.temperatura").value(27.5))
                .andExpect(jsonPath("$.condicion").value("NUBLADO"))
                .andExpect(jsonPath("$._links.self.href").exists())
                .andExpect(jsonPath("$._links.ciudad.href").value(containsString("/api/v1/ciudades/")));
    }

    @Test
    void getPorIdDevuelveElRegistroYSuCiudad() throws Exception {
        String ubicacion = registrar("Colombia", "Pereira", 24.0);

        mvc.perform(get(ubicacion).accept(MediaTypes.HAL_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.temperatura").value(24.0));

        String ciudad = mvc.perform(get(ubicacion).accept(MediaTypes.HAL_JSON))
                .andReturn().getResponse().getContentAsString();
        org.junit.jupiter.api.Assertions.assertTrue(ciudad.contains("/api/v1/ciudades/"));
    }

    @Test
    void getPaginadoDevuelvePaginaYEnlacesDeNavegacion() throws Exception {
        for (int i = 0; i < 3; i++) {
            registrar("Chile", "Santiago", 15.0 + i);
        }

        mvc.perform(get("/api/v1/clima").param("pais", "Chile").param("ciudad", "Santiago")
                        .param("page", "0").param("size", "2").accept(MediaTypes.HAL_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.size").value(2))
                .andExpect(jsonPath("$.page.totalElements").value(3))
                .andExpect(jsonPath("$.page.totalPages").value(2))
                .andExpect(jsonPath("$._embedded").exists())
                .andExpect(jsonPath("$._links.self.href").exists())
                .andExpect(jsonPath("$._links.first.href").exists())
                .andExpect(jsonPath("$._links.next.href").exists())
                .andExpect(jsonPath("$._links.last.href").exists())
                .andExpect(jsonPath("$._links.ciudad.href").exists())
                .andExpect(jsonPath("$._links.prev").doesNotExist());

        mvc.perform(get("/api/v1/clima").param("pais", "Chile").param("ciudad", "Santiago")
                        .param("page", "1").param("size", "2").accept(MediaTypes.HAL_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._links.prev.href").exists())
                .andExpect(jsonPath("$._links.next").doesNotExist());
    }

    @Test
    void laBusquedaIgnoraMayusculas() throws Exception {
        registrar("Peru", "Lima", 19.0);
        mvc.perform(get("/api/v1/clima").param("pais", "PERU").param("ciudad", "lima"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(1));
    }

    @Test
    void unPostInvalidaLaCacheYLaSiguienteConsultaVeElDatoNuevo() throws Exception {
        registrar("Ecuador", "Quito", 14.0);
        mvc.perform(get("/api/v1/clima").param("pais", "Ecuador").param("ciudad", "Quito"))
                .andExpect(jsonPath("$.page.totalElements").value(1));
        // segunda consulta: sale de la cache
        mvc.perform(get("/api/v1/clima").param("pais", "Ecuador").param("ciudad", "Quito"))
                .andExpect(jsonPath("$.page.totalElements").value(1));

        registrar("Ecuador", "Quito", 15.0);
        mvc.perform(get("/api/v1/clima").param("pais", "Ecuador").param("ciudad", "Quito"))
                .andExpect(jsonPath("$.page.totalElements").value(2));
    }

    @Test
    void ciudadInexistenteDevuelve404ConProblemDetail() throws Exception {
        mvc.perform(get("/api/v1/clima").param("pais", "Narnia").param("ciudad", "Cair Paravel"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Recurso no encontrado"))
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void faltanParametrosDevuelve400() throws Exception {
        mvc.perform(get("/api/v1/clima").param("pais", "Colombia"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void sizeFueraDeRangoDevuelve400() throws Exception {
        mvc.perform(get("/api/v1/clima").param("pais", "Colombia").param("ciudad", "Medellin").param("size", "1000"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Solicitud invalida"));
    }

    @Test
    void postInvalidoDevuelve400ConDetalleDeCampos() throws Exception {
        mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pais\":\"\",\"ciudad\":\"X\",\"temperatura\":500,\"humedad\":150}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Error de validacion"))
                .andExpect(jsonPath("$.errores.pais").exists())
                .andExpect(jsonPath("$.errores.temperatura").exists())
                .andExpect(jsonPath("$.errores.humedad").exists())
                .andExpect(jsonPath("$.errores.condicion").exists());
    }

    @Test
    void getPorIdInexistenteDevuelve404() throws Exception {
        mvc.perform(get("/api/v1/clima/9999999")).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/ciudades/9999999")).andExpect(status().isNotFound());
    }

    @Test
    void getCiudadPorIdDevuelveLaCiudadDelCatalogo() throws Exception {
        registrar("Mexico", "Monterrey", 30.0);
        String json = mvc.perform(get("/api/v1/clima").param("pais", "Mexico").param("ciudad", "Monterrey"))
                .andReturn().getResponse().getContentAsString();
        int inicio = json.indexOf("/api/v1/ciudades/");
        org.junit.jupiter.api.Assertions.assertTrue(inicio > 0);
        String ruta = json.substring(inicio, json.indexOf('"', inicio));

        mvc.perform(get(ruta))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Monterrey"))
                .andExpect(jsonPath("$.pais").value("Mexico"))
                .andExpect(jsonPath("$._links.self.href").exists());
    }

    @Test
    void postConCiudadFueraDelCatalogoDevuelve422SinCrearla() throws Exception {
        mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("Colombia", "Gotham", 20.0)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.title").value("Referencia inexistente"))
                .andExpect(jsonPath("$.errores.ciudad").value(containsString("Gotham")));

        mvc.perform(get("/api/v1/clima").param("pais", "Colombia").param("ciudad", "Gotham"))
                .andExpect(status().isNotFound());
    }

    @Test
    void postConPaisFueraDelCatalogoDevuelve422EnElCampoPais() throws Exception {
        mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("Narnia", "Cair Paravel", 20.0)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errores.pais").value(containsString("Narnia")))
                .andExpect(jsonPath("$.errores.ciudad").doesNotExist());
    }

    @Test
    void postIgnoraMayusculasYEspaciosAlBuscarEnElCatalogo() throws Exception {
        mvc.perform(post("/api/v1/clima").contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo(" colombia ", "ARMENIA", 22.0)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$._links.ciudad.href").value(containsString("/api/v1/ciudades/5")));
    }
}
