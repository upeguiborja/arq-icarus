package com.udea.icarus.ciudad.internal;

import com.udea.icarus.ciudad.PaisResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.Optional;

/**
 * Repositorio de solo lectura (ADR003): extiende Repository y no JpaRepository, asi que no expone save ni delete.
 */
public interface CiudadRepository extends Repository<Ciudad, Long> {

    Optional<Ciudad> findById(Long id);

    Optional<Ciudad> findByPaisIgnoreCaseAndNombreIgnoreCase(String pais, String nombre);

    boolean existsByPaisIgnoreCase(String pais);

    Page<Ciudad> findAll(Pageable paginacion);

    Page<Ciudad> findByPaisIgnoreCase(String pais, Pageable paginacion);

    /** Los paises se derivan de la tabla ciudad; no hay una tabla pais aparte (ADR003). */
    @Query(value = """
            select new com.udea.icarus.ciudad.PaisResponse(c.pais, c.codigoPais, count(c))
            from Ciudad c
            group by c.pais, c.codigoPais
            order by c.pais
            """,
            countQuery = "select count(distinct c.pais) from Ciudad c")
    Page<PaisResponse> listarPaises(Pageable paginacion);
}
