package com.udea.icarus.clima;

import com.udea.icarus.ciudad.CiudadResponse;
import com.udea.icarus.ciudad.CiudadService;
import com.udea.icarus.ciudad.DatosCiudad;
import com.udea.icarus.clima.internal.Clima;
import com.udea.icarus.clima.internal.ClimaRepository;
import com.udea.icarus.shared.CacheConfig;
import com.udea.icarus.shared.RecursoNoEncontradoException;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class ClimaService {

    private final ClimaRepository repositorio;
    private final CiudadService ciudades;
    private final Counter registros;

    public ClimaService(ClimaRepository repositorio, CiudadService ciudades, MeterRegistry metricas) {
        this.repositorio = repositorio;
        this.ciudades = ciudades;
        // Metrica de negocio propia: en Prometheus aparece como clima_registros_total
        this.registros = Counter.builder("clima.registros")
                .description("Observaciones de clima registradas desde que arranco la aplicacion")
                .register(metricas);
    }

    /**
     * Consulta paginada por pais y ciudad, ordenada de la observacion mas reciente a la mas antigua.
     * El resultado se guarda en Redis por pais + ciudad + page + size (TTL 5 minutos).
     */
    @Cacheable(cacheNames = CacheConfig.CLIMA_PAGINADO,
            key = "#pais.trim().toLowerCase() + '|' + #ciudad.trim().toLowerCase() + '|' + #page + '|' + #size")
    @Transactional(readOnly = true)
    public ClimaPagina consultar(String pais, String ciudad, int page, int size) {
        CiudadResponse c = ciudades.buscar(pais, ciudad)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe la ciudad '" + ciudad + "' en el pais '" + pais + "'"));
        Page<Clima> pagina = repositorio.findByCiudadId(c.id(),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "fechaObservacion")));
        return new ClimaPagina(c, pagina.getContent().stream().map(this::aRespuesta).toList(),
                page, size, pagina.getTotalElements());
    }

    @Transactional(readOnly = true)
    public ClimaResponse obtener(Long id) {
        return repositorio.findById(id)
                .map(this::aRespuesta)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe un registro de clima con id " + id));
    }

    /**
     * Registra una observacion. Crea la ciudad si no existe. Invalida la cache para que la siguiente consulta
     * vea el dato nuevo (se borran todas las entradas; el TTL de 5 minutos acota cualquier desfase).
     * No es @Transactional a proposito: la escritura se confirma antes de invalidar la cache.
     */
    @CacheEvict(cacheNames = CacheConfig.CLIMA_PAGINADO, allEntries = true)
    public ClimaResponse registrar(ClimaRequest datos) {
        CiudadResponse c = ciudades.obtenerOCrear(new DatosCiudad(
                datos.ciudad(), datos.pais(), datos.codigoPais(), datos.latitud(), datos.longitud()));

        Clima clima = new Clima();
        clima.setCiudadId(c.id());
        clima.setFechaObservacion(datos.fechaObservacion() != null ? datos.fechaObservacion() : Instant.now());
        clima.setTemperatura(datos.temperatura());
        clima.setSensacionTermica(datos.sensacionTermica());
        clima.setHumedad(datos.humedad());
        clima.setPresion(datos.presion());
        clima.setVelocidadViento(datos.velocidadViento());
        clima.setDireccionViento(datos.direccionViento());
        clima.setPrecipitacion(datos.precipitacion());
        clima.setCondicion(datos.condicion());
        clima.setDescripcion(datos.descripcion());

        ClimaResponse guardado = aRespuesta(repositorio.save(clima));
        registros.increment();
        return guardado;
    }

    private ClimaResponse aRespuesta(Clima c) {
        return new ClimaResponse(c.getId(), c.getCiudadId(), c.getFechaObservacion(), c.getTemperatura(),
                c.getSensacionTermica(), c.getHumedad(), c.getPresion(), c.getVelocidadViento(),
                c.getDireccionViento(), c.getPrecipitacion(), c.getCondicion(), c.getDescripcion());
    }
}
