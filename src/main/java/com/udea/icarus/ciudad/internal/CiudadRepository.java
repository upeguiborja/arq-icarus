package com.udea.icarus.ciudad.internal;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CiudadRepository extends JpaRepository<Ciudad, Long> {

    Optional<Ciudad> findByPaisIgnoreCaseAndNombreIgnoreCase(String pais, String nombre);
}
