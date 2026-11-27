package com.udea.icarus.ciudad;

import java.io.Serializable;

/** Pais del catalogo: nombre, codigo ISO 3166-1 alfa-2 y numero de ciudades. Serializable para Redis. */
public record PaisResponse(String nombre, String codigoPais, long ciudades) implements Serializable {
}
