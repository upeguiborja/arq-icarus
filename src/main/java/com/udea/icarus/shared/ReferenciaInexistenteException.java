package com.udea.icarus.shared;

/**
 * El cuerpo de la peticion es valido pero referencia un dato que no existe (por ejemplo, una ciudad fuera
 * del catalogo). Se traduce a HTTP 422 con el campo afectado en "errores" (ADR003).
 */
public class ReferenciaInexistenteException extends RuntimeException {

    private final String campo;

    public ReferenciaInexistenteException(String campo, String mensaje) {
        super(mensaje);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
