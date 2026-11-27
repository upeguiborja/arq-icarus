package com.udea.icarus.shared;

/** Se lanza cuando los parametros de una consulta no son validos. Se traduce a HTTP 400. */
public class SolicitudInvalidaException extends RuntimeException {

    public SolicitudInvalidaException(String mensaje) {
        super(mensaje);
    }
}
