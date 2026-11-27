package com.udea.icarus.ciudad;

import com.udea.icarus.ciudad.internal.Ciudad;
import com.udea.icarus.ciudad.internal.CiudadRepository;
import com.udea.icarus.shared.CacheConfig;
import com.udea.icarus.shared.RecursoNoEncontradoException;
import com.udea.icarus.shared.ReferenciaInexistenteException;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * API publica del modulo ciudad. El modulo clima solo puede hablar con ciudad a traves de esta clase.
 * Las ciudades son un catalogo de solo lectura (ADR003): este servicio consulta y valida, nunca escribe.
 */
@Service
@Transactional(readOnly = true)
public class CiudadService {

    private final CiudadRepository repositorio;

    public CiudadService(CiudadRepository repositorio) {
        this.repositorio = repositorio;
    }

    public Optional<CiudadResponse> buscar(String pais, String nombre) {
        return repositorio.findByPaisIgnoreCaseAndNombreIgnoreCase(pais.trim(), nombre.trim())
                .map(this::aRespuesta);
    }

    public CiudadResponse obtener(Long id) {
        return repositorio.findById(id)
                .map(this::aRespuesta)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe una ciudad con id " + id));
    }

    /**
     * Devuelve la ciudad del catalogo identificada por pais y nombre (sin distinguir mayusculas).
     *
     * @throws ReferenciaInexistenteException si el pais o la ciudad no estan en el catalogo; indica cual de
     *                                        los dos campos fallo para que el cliente lo muestre en su lugar
     */
    public CiudadResponse validarDelCatalogo(String pais, String nombre) {
        String p = pais.trim();
        String n = nombre.trim();
        return repositorio.findByPaisIgnoreCaseAndNombreIgnoreCase(p, n)
                .map(this::aRespuesta)
                .orElseThrow(() -> repositorio.existsByPaisIgnoreCase(p)
                        ? new ReferenciaInexistenteException("ciudad",
                                "La ciudad '" + n + "' no esta en el catalogo de " + p)
                        : new ReferenciaInexistenteException("pais", "El pais '" + p + "' no esta en el catalogo"));
    }

    /** Paises del catalogo ordenados por nombre. */
    @Cacheable(cacheNames = CacheConfig.CATALOGO_PAISES, key = "#page + '|' + #size")
    public PaginaCatalogo<PaisResponse> listarPaises(int page, int size) {
        Page<PaisResponse> pagina = repositorio.listarPaises(PageRequest.of(page, size));
        return new PaginaCatalogo<>(pagina.getContent(), page, size, pagina.getTotalElements());
    }

    /**
     * Ciudades del catalogo ordenadas por nombre; si se indica un pais, solo las de ese pais.
     *
     * @throws RecursoNoEncontradoException si el pais no esta en el catalogo
     */
    @Cacheable(cacheNames = CacheConfig.CATALOGO_CIUDADES,
            key = "(#pais == null ? '' : #pais.trim().toLowerCase()) + '|' + #page + '|' + #size")
    public PaginaCatalogo<CiudadResponse> listarCiudades(String pais, int page, int size) {
        PageRequest paginacion = PageRequest.of(page, size, Sort.by("nombre"));
        Page<Ciudad> pagina;
        if (pais == null) {
            pagina = repositorio.findAll(paginacion);
        } else {
            if (!repositorio.existsByPaisIgnoreCase(pais.trim())) {
                throw new RecursoNoEncontradoException("No existe el pais '" + pais.trim() + "' en el catalogo");
            }
            pagina = repositorio.findByPaisIgnoreCase(pais.trim(), paginacion);
        }
        return new PaginaCatalogo<>(pagina.getContent().stream().map(this::aRespuesta).toList(),
                page, size, pagina.getTotalElements());
    }

    private CiudadResponse aRespuesta(Ciudad c) {
        return new CiudadResponse(c.getId(), c.getNombre(), c.getPais(), c.getCodigoPais(), c.getLatitud(), c.getLongitud());
    }
}
