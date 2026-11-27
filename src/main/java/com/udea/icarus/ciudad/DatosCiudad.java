package com.udea.icarus.ciudad;

/** Datos para crear una ciudad. Los modulos externos los envian a CiudadService. */
public record DatosCiudad(String nombre, String pais, String codigoPais, Double latitud, Double longitud) {
}
