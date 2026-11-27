package com.udea.icarus.clima.internal;

import com.udea.icarus.clima.Condicion;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/**
 * Observacion de clima. Guarda solo el id de la ciudad (no la entidad Ciudad) para respetar la frontera
 * entre modulos; la llave foranea existe en la base de datos (migracion Flyway).
 */
@Entity
@Table(name = "clima")
public class Clima {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long ciudadId;

    @Column(nullable = false)
    private Instant fechaObservacion;

    /** Grados Celsius. */
    @Column(nullable = false)
    private Double temperatura;

    /** Grados Celsius. */
    private Double sensacionTermica;

    /** Porcentaje 0 a 100. */
    @Column(nullable = false)
    private Integer humedad;

    /** Hectopascales. */
    private Double presion;

    /** Kilometros por hora. */
    private Double velocidadViento;

    /** Grados 0 a 360. */
    private Integer direccionViento;

    /** Milimetros. */
    private Double precipitacion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Condicion condicion;

    @Column(length = 255)
    private String descripcion;

    public Long getId() { return id; }
    public Long getCiudadId() { return ciudadId; }
    public void setCiudadId(Long ciudadId) { this.ciudadId = ciudadId; }
    public Instant getFechaObservacion() { return fechaObservacion; }
    public void setFechaObservacion(Instant fechaObservacion) { this.fechaObservacion = fechaObservacion; }
    public Double getTemperatura() { return temperatura; }
    public void setTemperatura(Double temperatura) { this.temperatura = temperatura; }
    public Double getSensacionTermica() { return sensacionTermica; }
    public void setSensacionTermica(Double sensacionTermica) { this.sensacionTermica = sensacionTermica; }
    public Integer getHumedad() { return humedad; }
    public void setHumedad(Integer humedad) { this.humedad = humedad; }
    public Double getPresion() { return presion; }
    public void setPresion(Double presion) { this.presion = presion; }
    public Double getVelocidadViento() { return velocidadViento; }
    public void setVelocidadViento(Double velocidadViento) { this.velocidadViento = velocidadViento; }
    public Integer getDireccionViento() { return direccionViento; }
    public void setDireccionViento(Integer direccionViento) { this.direccionViento = direccionViento; }
    public Double getPrecipitacion() { return precipitacion; }
    public void setPrecipitacion(Double precipitacion) { this.precipitacion = precipitacion; }
    public Condicion getCondicion() { return condicion; }
    public void setCondicion(Condicion condicion) { this.condicion = condicion; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
}
