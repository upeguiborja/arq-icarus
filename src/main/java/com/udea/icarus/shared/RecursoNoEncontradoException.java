package com.udea.icarus.shared;

/** Se lanza cuando un recurso (ciudad o registro de clima) no existe. Se traduce a HTTP 404. */
public class RecursoNoEncontradoException extends RuntimeException {

    public RecursoNoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
