package com.udea.icarus.ciudad;

import java.io.Serializable;

/** Vista publica de una ciudad. Es Serializable porque viaja dentro de valores guardados en Redis. */
public record CiudadResponse(Long id, String nombre, String pais, String codigoPais, Double latitud, Double longitud)
        implements Serializable {
}
