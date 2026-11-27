package com.udea.icarus.ciudad.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.Immutable;

/**
 * Entidad interna del modulo ciudad: otros modulos no deben usarla, solo CiudadService.
 * Es de solo lectura (ADR003): las ciudades se cargan con migraciones Flyway y la aplicacion no las escribe.
 */
@Entity
@Immutable
@Table(name = "ciudad", uniqueConstraints = @UniqueConstraint(columnNames = {"pais", "nombre"}))
public class Ciudad {

    @Id
    private Long id;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 120)
    private String pais;

    /** Codigo ISO 3166-1 alfa-2, por ejemplo CO. */
    @Column(length = 2)
    private String codigoPais;

    private Double latitud;

    private Double longitud;

    protected Ciudad() {
        // Requerido por JPA
    }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public String getPais() { return pais; }
    public String getCodigoPais() { return codigoPais; }
    public Double getLatitud() { return latitud; }
    public Double getLongitud() { return longitud; }
}
