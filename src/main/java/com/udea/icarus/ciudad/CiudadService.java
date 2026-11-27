package com.udea.icarus.ciudad;

import com.udea.icarus.ciudad.internal.Ciudad;
import com.udea.icarus.ciudad.internal.CiudadRepository;
import com.udea.icarus.shared.RecursoNoEncontradoException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/** API publica del modulo ciudad. El modulo clima solo puede hablar con ciudad a traves de esta clase. */
@Service
public class CiudadService {

    private final CiudadRepository repositorio;

    public CiudadService(CiudadRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional(readOnly = true)
    public Optional<CiudadResponse> buscar(String pais, String nombre) {
        return repositorio.findByPaisIgnoreCaseAndNombreIgnoreCase(pais.trim(), nombre.trim())
                .map(this::aRespuesta);
    }

    @Transactional(readOnly = true)
    public CiudadResponse obtener(Long id) {
        return repositorio.findById(id)
                .map(this::aRespuesta)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe una ciudad con id " + id));
    }

    /** Devuelve la ciudad si ya existe; si no, la crea. */
    @Transactional
    public CiudadResponse obtenerOCrear(DatosCiudad datos) {
        String pais = datos.pais().trim();
        String nombre = datos.nombre().trim();
        return repositorio.findByPaisIgnoreCaseAndNombreIgnoreCase(pais, nombre)
                .map(this::aRespuesta)
                .orElseGet(() -> {
                    Ciudad nueva = new Ciudad();
                    nueva.setPais(pais);
                    nueva.setNombre(nombre);
                    nueva.setCodigoPais(datos.codigoPais() == null ? null : datos.codigoPais().toUpperCase());
                    nueva.setLatitud(datos.latitud());
                    nueva.setLongitud(datos.longitud());
                    return aRespuesta(repositorio.save(nueva));
                });
    }

    private CiudadResponse aRespuesta(Ciudad c) {
        return new CiudadResponse(c.getId(), c.getNombre(), c.getPais(), c.getCodigoPais(), c.getLatitud(), c.getLongitud());
    }
}
